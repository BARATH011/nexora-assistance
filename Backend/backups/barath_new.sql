-- ============================================================================
-- barath_new.sql
-- 1. Remove separate "Enterprise Insights" menu from existing DBs
-- 2. Create dedicated "nexora_assistance_db" for Nexora Assistance
--    with auth, menu, chatbot tables, and Multi-DB Connection Registry
-- ============================================================================

-- PART A: Clean up /enterprise-insights menu in current DB (if present)
DECLARE @insightsMenuId INT;
SELECT TOP 1 @insightsMenuId = id
FROM menu_settings
WHERE url = '/enterprise-insights';

IF @insightsMenuId IS NOT NULL
BEGIN
  DELETE FROM users_menu_access
  WHERE menu_id = @insightsMenuId;

  DELETE FROM menu_settings
  WHERE id = @insightsMenuId;
END
GO

-- PART B: Create Multi-DB Connections table in current DB (if not exists)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[nexora_db_connections]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[nexora_db_connections] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [connection_name] NVARCHAR(150) NOT NULL,
    [db_server] NVARCHAR(200) NOT NULL,
    [db_port] INT NOT NULL DEFAULT 1433,
    [db_name] NVARCHAR(100) NOT NULL,
    [db_user] NVARCHAR(100) NOT NULL,
    [db_password] NVARCHAR(255) NOT NULL DEFAULT '',
    [domain_pack] NVARCHAR(100) NOT NULL DEFAULT 'energy-fitness',
    [is_default] BIT NOT NULL DEFAULT 0,
    [is_active] BIT NOT NULL DEFAULT 1,
    [created_by] INT NULL,
    [created_at] DATETIME NOT NULL DEFAULT GETDATE()
  );
END
GO

-- PART C: Create dedicated Nexora Assistance database (nexora_assistance_db)
IF DB_ID(N'nexora_assistance_db') IS NULL
BEGIN
  CREATE DATABASE [nexora_assistance_db];
END
GO

USE [nexora_assistance_db];
GO

-- 1. Core Auth & ERP Tables required for Login in nexora_assistance_db
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[users]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[users] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [code] NVARCHAR(50) NULL,
    [name] NVARCHAR(150) NOT NULL,
    [email] NVARCHAR(150) NULL,
    [password] NVARCHAR(255) NOT NULL,
    [emp_id] INT NULL,
    [default_company_id] INT NULL,
    [is_super_user] BIT NOT NULL DEFAULT 1,
    [is_active] BIT NOT NULL DEFAULT 1,
    [created_at] DATETIME NOT NULL DEFAULT GETDATE()
  );

  -- Copy existing active users from efs_live_db if available on same SQL instance
  IF DB_ID(N'efs_live_db') IS NOT NULL
  BEGIN
    SET IDENTITY_INSERT [dbo].[users] ON;
    INSERT INTO [dbo].[users] ([id], [code], [name], [email], [password], [emp_id], [default_company_id], [is_super_user], [is_active], [created_at])
    SELECT [id], [code], [name], [email], [password], [emp_id], [default_company_id], ISNULL([is_super_user], 0), ISNULL([is_active], 1), ISNULL([created_at], GETDATE())
    FROM [efs_live_db].[dbo].[users];
    SET IDENTITY_INSERT [dbo].[users] OFF;
  END
END
ELSE
BEGIN
  -- Sync any missing users from efs_live_db into existing users table
  IF DB_ID(N'efs_live_db') IS NOT NULL
  BEGIN
    SET IDENTITY_INSERT [dbo].[users] ON;
    INSERT INTO [dbo].[users] ([id], [code], [name], [email], [password], [emp_id], [default_company_id], [is_super_user], [is_active], [created_at])
    SELECT src.[id], src.[code], src.[name], src.[email], src.[password], src.[emp_id], src.[default_company_id], ISNULL(src.[is_super_user], 0), ISNULL(src.[is_active], 1), ISNULL(src.[created_at], GETDATE())
    FROM [efs_live_db].[dbo].[users] src
    WHERE NOT EXISTS (SELECT 1 FROM [dbo].[users] dst WHERE dst.[id] = src.[id]);
    SET IDENTITY_INSERT [dbo].[users] OFF;
  END
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[employees]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[employees] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [name] NVARCHAR(150) NULL,
    [email] NVARCHAR(150) NULL,
    [is_active] BIT NOT NULL DEFAULT 1
  );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[settings]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[settings] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [name] NVARCHAR(100) NOT NULL,
    [default_value] NVARCHAR(255) NULL,
    [current_value] NVARCHAR(255) NULL
  );

  INSERT INTO [dbo].[settings] ([name], [default_value], [current_value]) VALUES
    ('user_view', 'tabview', 'tabview'),
    ('tax_code', '1', '1'),
    ('sales_tax_code', '1', '1'),
    ('enable_branch', '1', '1'),
    ('currency', '1', '1'),
    ('enable_product_image', '0', '0');
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[company_details]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[company_details] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [company_name] NVARCHAR(200) NULL,
    [is_active] BIT NOT NULL DEFAULT 1
  );

  INSERT INTO [dbo].[company_details] ([company_name], [is_active])
  VALUES ('Nexora Assistance Workspace', 1);
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[currency]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[currency] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [code] NVARCHAR(20) NULL,
    [symbol] NVARCHAR(20) NULL,
    [name] NVARCHAR(100) NULL
  );

  INSERT INTO [dbo].[currency] ([code], [symbol], [name])
  VALUES ('INR', N'₹', 'Indian Rupee');
END
GO

-- 2. Sidebar Menu Tables (Dashboard + Nexora Assistance)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[menu_settings]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[menu_settings] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [name] NVARCHAR(MAX) NULL,
    [current_name] NVARCHAR(MAX) NULL,
    [type] NVARCHAR(MAX) NULL,
    [url] NVARCHAR(MAX) NULL,
    [icon] NVARCHAR(MAX) NULL,
    [parent_id] INT NULL,
    [sort_order] INT NULL,
    [created_at] DATETIME2(7) NOT NULL DEFAULT GETDATE(),
    [updated_by] INT NULL,
    [updated_at] DATETIME2(7) NULL,
    [category_id] INT NULL,
    [is_approval] TINYINT NULL DEFAULT 0,
    [is_serial_no] TINYINT NULL DEFAULT 0,
    [is_active] TINYINT NOT NULL DEFAULT 1
  );

  SET IDENTITY_INSERT [dbo].[menu_settings] ON;
  INSERT INTO [dbo].[menu_settings] ([id], [name], [current_name], [type], [url], [icon], [parent_id], [sort_order], [created_at], [is_active]) VALUES
    (1, 'Root', 'Root', 'group', '', '', 0, 0, GETDATE(), 1),
    (2, 'Dashboard', 'Dashboard', 'item', '/dashboard', 'admin_dashboard', 1, 1, GETDATE(), 1),
    (3, 'Nexora Assistance', 'Nexora Assistance', 'item', '/nexora-assistance', 'feather icon-message-square', 1, 2, GETDATE(), 1),
    (4, 'Database', 'Database', 'item', '/databases', 'feather icon-database', 1, 3, GETDATE(), 1);
  SET IDENTITY_INSERT [dbo].[menu_settings] OFF;
END
GO

-- Ensure "Database" menu exists even if nexora_assistance_db was created earlier
IF NOT EXISTS (SELECT 1 FROM [dbo].[menu_settings] WHERE [url] = '/databases')
BEGIN
  INSERT INTO [dbo].[menu_settings] ([name], [current_name], [type], [url], [icon], [parent_id], [sort_order], [created_at], [is_active])
  VALUES ('Database', 'Database', 'item', '/databases', 'feather icon-database', 1, 3, GETDATE(), 1);
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[users_menu_access]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[users_menu_access] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [user_id] INT NOT NULL,
    [menu_id] INT NOT NULL,
    [is_list] BIT NULL DEFAULT 1,
    [is_addnew] BIT NULL DEFAULT 0,
    [is_edit] BIT NULL DEFAULT 0,
    [is_view] BIT NULL DEFAULT 1,
    [created_by] INT NOT NULL DEFAULT 1,
    [created_at] DATETIME NOT NULL DEFAULT GETDATE(),
    [updated_by] INT NULL,
    [updated_at] DATETIME NULL,
    [is_fullaccess] BIT NULL DEFAULT 1
  );

  INSERT INTO [dbo].[users_menu_access] ([user_id], [menu_id], [is_list], [is_addnew], [is_edit], [is_view], [created_by], [created_at], [is_fullaccess])
  SELECT u.id, m.id, 1, 0, 0, 1, 1, GETDATE(), 1
  FROM [dbo].[users] u
  CROSS JOIN [dbo].[menu_settings] m
  WHERE m.parent_id = 1 AND m.is_active = 1;
END
ELSE
BEGIN
  INSERT INTO [dbo].[users_menu_access] ([user_id], [menu_id], [is_list], [is_addnew], [is_edit], [is_view], [created_by], [created_at], [is_fullaccess])
  SELECT u.id, m.id, 1, 0, 0, 1, 1, GETDATE(), 1
  FROM [dbo].[users] u
  CROSS JOIN [dbo].[menu_settings] m
  WHERE m.parent_id = 1
    AND m.is_active = 1
    AND NOT EXISTS (
      SELECT 1 FROM [dbo].[users_menu_access] uma
      WHERE uma.user_id = u.id AND uma.menu_id = m.id
    );
END
GO

-- 3. Multi-DB Connections Registry Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[nexora_db_connections]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[nexora_db_connections] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [connection_name] NVARCHAR(150) NOT NULL,
    [db_server] NVARCHAR(200) NOT NULL,
    [db_port] INT NOT NULL DEFAULT 1433,
    [db_name] NVARCHAR(100) NOT NULL,
    [db_user] NVARCHAR(100) NOT NULL,
    [db_password] NVARCHAR(255) NOT NULL DEFAULT '',
    [domain_pack] NVARCHAR(100) NOT NULL DEFAULT 'energy-fitness',
    [is_default] BIT NOT NULL DEFAULT 0,
    [is_active] BIT NOT NULL DEFAULT 1,
    [created_by] INT NULL,
    [created_at] DATETIME NOT NULL DEFAULT GETDATE()
  );

  -- Seed default EFS Live DB connection (update server/user/password as needed)
  INSERT INTO [dbo].[nexora_db_connections] ([connection_name], [db_server], [db_port], [db_name], [db_user], [db_password], [domain_pack], [is_default], [is_active], [created_by])
  VALUES ('EFS Live DB', 'localhost\SQLEXPRESS', 1433, 'efs_live_db', 'sa', '', 'energy-fitness', 1, 1, 1);
END
GO

-- 4. Chatbot Storage Tables in nexora_assistance_db
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_recent_entities]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[chatbot_recent_entities] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [userId] INT NOT NULL,
    [entityType] NVARCHAR(50) NOT NULL,
    [entityCode] NVARCHAR(100) NOT NULL,
    [entityName] NVARCHAR(255) NOT NULL,
    [useCount] INT NOT NULL DEFAULT 1,
    [lastUsedAt] DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT [UQ_chatbot_recent_entities_user_entity] UNIQUE ([userId], [entityType], [entityCode])
  );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_conversations]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[chatbot_conversations] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [userId] INT NOT NULL,
    [title] NVARCHAR(255) NOT NULL DEFAULT 'New Chat',
    [isPinned] BIT NOT NULL DEFAULT 0,
    [isDeleted] BIT NOT NULL DEFAULT 0,
    [createdAt] DATETIME NOT NULL DEFAULT GETDATE(),
    [updatedAt] DATETIME NOT NULL DEFAULT GETDATE()
  );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_messages]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[chatbot_messages] (
    [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
    [conversationId] NVARCHAR(64) NOT NULL,
    [userId] INT NOT NULL,
    [role] NVARCHAR(20) NOT NULL,
    [content] NVARCHAR(MAX) NOT NULL,
    [tableData] NVARCHAR(MAX) NULL,
    [keyMetrics] NVARCHAR(MAX) NULL,
    [spec] NVARCHAR(MAX) NULL,
    [payload] NVARCHAR(MAX) NULL,
    [intent] NVARCHAR(100) NULL,
    [version] INT NOT NULL DEFAULT 1,
    [parentMessageId] NVARCHAR(64) NULL,
    [isCurrent] BIT NOT NULL DEFAULT 1,
    [feedback] NVARCHAR(20) NULL,
    [feedbackNotes] NVARCHAR(MAX) NULL,
    [createdAt] DATETIME NOT NULL DEFAULT GETDATE()
  );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_shares]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[chatbot_shares] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [shareToken] NVARCHAR(64) NOT NULL UNIQUE,
    [conversationId] NVARCHAR(64) NULL,
    [messageId] NVARCHAR(64) NULL,
    [userId] INT NOT NULL,
    [title] NVARCHAR(255) NOT NULL,
    [snapshot] NVARCHAR(MAX) NOT NULL,
    [isRevoked] BIT NOT NULL DEFAULT 0,
    [expiresAt] DATETIME NULL,
    [createdAt] DATETIME NOT NULL DEFAULT GETDATE(),
    [revokedAt] DATETIME NULL
  );
END
GO

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_audit_logs]') AND type IN (N'U'))
BEGIN
  CREATE TABLE [dbo].[chatbot_audit_logs] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [userId] INT NULL,
    [intent] NVARCHAR(100) NULL,
    [params] NVARCHAR(MAX) NULL,
    [durationMs] INT NULL,
    [status] NVARCHAR(50) NULL,
    [createdAt] DATETIME NOT NULL DEFAULT GETDATE()
  );
END
GO
