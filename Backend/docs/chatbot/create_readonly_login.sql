-- ==============================================================================
-- Nexora ERP Chatbot - Read-Only SQL Login & Security Hardening Script
-- Database: efs_live_db
-- Description: Creates a strictly read-only SQL Server login and database user
--              for the generic read-only query feature. Grants db_datareader and
--              explicitly DENIES SELECT on all sensitive, technical, and audit tables.
--
-- IMPORTANT: DO NOT RUN THIS SCRIPT AUTOMATICALLY. Review and execute manually
--            as a database administrator (sysadmin / sa).
-- ==============================================================================

USE [master];
GO

-- 1. Create SQL Server Login with a strong password
IF NOT EXISTS (SELECT name FROM sys.server_principals WHERE name = 'nexora_readonly')
BEGIN
    CREATE LOGIN [nexora_readonly] 
    WITH PASSWORD = 'ChangeThisStrongPassword2026!#',
         CHECK_POLICY = ON,
         CHECK_EXPIRATION = OFF,
         DEFAULT_DATABASE = [efs_live_db];
    PRINT 'Login [nexora_readonly] created successfully.';
END
ELSE
BEGIN
    PRINT 'Login [nexora_readonly] already exists.';
END
GO

USE [efs_live_db];
GO

-- 2. Create Database User mapped to the login
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'nexora_readonly')
BEGIN
    CREATE USER [nexora_readonly] FOR LOGIN [nexora_readonly];
    PRINT 'Database user [nexora_readonly] created in [efs_live_db].';
END
ELSE
BEGIN
    PRINT 'Database user [nexora_readonly] already exists.';
END
GO

-- 3. Grant db_datareader role (read-only access to tables and views)
ALTER ROLE [db_datareader] ADD MEMBER [nexora_readonly];
PRINT 'Role [db_datareader] granted to [nexora_readonly].';
GO

-- 4. Strictly DENY SELECT on Sensitive and Authentication Tables
DENY SELECT ON [dbo].[users] TO [nexora_readonly];
DENY SELECT ON [dbo].[USER] TO [nexora_readonly];
DENY SELECT ON [dbo].[users_device_token] TO [nexora_readonly];
DENY SELECT ON [dbo].[users_menu_access] TO [nexora_readonly];
DENY SELECT ON [dbo].[users_branch] TO [nexora_readonly];
DENY SELECT ON [dbo].[alert_setup_users] TO [nexora_readonly];
DENY SELECT ON [dbo].[settings] TO [nexora_readonly];

-- 5. Strictly DENY SELECT on Internal Audit and Edit Logs
DENY SELECT ON [dbo].[revision_logs] TO [nexora_readonly];
DENY SELECT ON [dbo].[document_edit_log] TO [nexora_readonly];
DENY SELECT ON [dbo].[purchase_orders_log] TO [nexora_readonly];
DENY SELECT ON [dbo].[batch_transfer_log] TO [nexora_readonly];

-- 6. Strictly DENY SELECT on Technical and Chatbot Internal Tables
DENY SELECT ON [dbo].[chatbot_conversations] TO [nexora_readonly];
DENY SELECT ON [dbo].[chatbot_messages] TO [nexora_readonly];
DENY SELECT ON [dbo].[chatbot_message_versions] TO [nexora_readonly];
DENY SELECT ON [dbo].[chatbot_shares] TO [nexora_readonly];
DENY SELECT ON [dbo].[chatbot_recent_entities] TO [nexora_readonly];
DENY SELECT ON [dbo].[chatbot_logs] TO [nexora_readonly];
DENY SELECT ON [dbo].[StockAlertLog] TO [nexora_readonly];
DENY SELECT ON [dbo].[user_menu_sorting_access] TO [nexora_readonly];
DENY SELECT ON [dbo].[user_menu_sorting_order] TO [nexora_readonly];

-- 7. Strictly DENY SELECT on Sensitive Columns Across Queryable Master Tables
IF OBJECT_ID('[dbo].[businesspartners]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[businesspartners]([password]) TO [nexora_readonly];

IF OBJECT_ID('[dbo].[bp_contact_person]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[bp_contact_person]([password]) TO [nexora_readonly];

IF OBJECT_ID('[dbo].[employee]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[employee]([bank_account_no], [passport_no], [visa_no]) TO [nexora_readonly];

IF OBJECT_ID('[dbo].[banks]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[banks]([account_no]) TO [nexora_readonly];

IF OBJECT_ID('[dbo].[company_details]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[company_details]([pan_no]) TO [nexora_readonly];

IF OBJECT_ID('[dbo].[location]', 'U') IS NOT NULL
    DENY SELECT ON [dbo].[location]([pan_no]) TO [nexora_readonly];

PRINT 'Security policies applied. [nexora_readonly] configured with db_datareader and explicit DENY rules.';
GO

-- ==============================================================================
-- How to activate this read-only login for the generic chatbot query stage:
-- 1. In efs-backend/.env, configure:
--      CHATBOT_READONLY_DB_USER=nexora_readonly
--      CHATBOT_READONLY_DB_PASSWORD=ChangeThisStrongPassword2026!#
-- 2. When configured, genericQueryHandler uses this dedicated connection pool.
-- ==============================================================================
