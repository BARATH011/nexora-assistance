-- ============================================================================
-- Script: create_all_chatbot_tables.sql
-- Description: Consolidated, idempotent DDL script for Nexora Chatbot tables.
--              Includes CREATE TABLE / ALTER TABLE statements for:
--              1. chatbot_conversations
--              2. chatbot_messages (including the payload column)
--              3. chatbot_shares
--              4. chatbot_recent_entities
--
-- Safety: Written with IF NOT EXISTS checks so it can be run more than once
--         without throwing errors or altering existing data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Table: chatbot_conversations
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_conversations]') AND type in (N'U'))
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

    PRINT 'Table [dbo].[chatbot_conversations] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_conversations] already exists.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_conversations_user' AND object_id = OBJECT_ID(N'[dbo].[chatbot_conversations]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_conversations_user]
    ON [dbo].[chatbot_conversations] ([userId], [isDeleted], [isPinned] DESC, [updatedAt] DESC);
    PRINT 'Index [IX_chatbot_conversations_user] created.';
END
GO

-- ----------------------------------------------------------------------------
-- 2. Table: chatbot_messages
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_messages]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[chatbot_messages] (
        [id] NVARCHAR(64) NOT NULL PRIMARY KEY,
        [conversationId] NVARCHAR(64) NOT NULL,
        [userId] INT NOT NULL,
        [role] NVARCHAR(20) NOT NULL, -- 'user' | 'assistant'
        [content] NVARCHAR(MAX) NOT NULL,
        [tableData] NVARCHAR(MAX) NULL, -- JSON serialized table
        [keyMetrics] NVARCHAR(MAX) NULL, -- JSON serialized KPIs
        [spec] NVARCHAR(MAX) NULL, -- JSON serialized query spec
        [payload] NVARCHAR(MAX) NULL, -- Structured spec / full response payload
        [intent] NVARCHAR(100) NULL,
        [version] INT NOT NULL DEFAULT 1,
        [parentMessageId] NVARCHAR(64) NULL,
        [isCurrent] BIT NOT NULL DEFAULT 1,
        [feedback] NVARCHAR(20) NULL, -- 'thumbs_up' | 'thumbs_down' | 'none'
        [feedbackNotes] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE()
    );

    PRINT 'Table [dbo].[chatbot_messages] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_messages] already exists.';
END
GO

-- ALTER check for payload column if table pre-existed without it
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'chatbot_messages' AND COLUMN_NAME = 'payload'
)
BEGIN
    ALTER TABLE [dbo].[chatbot_messages] ADD [payload] NVARCHAR(MAX) NULL;
    PRINT 'Added [payload] column to [dbo].[chatbot_messages].';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_messages_conversation' AND object_id = OBJECT_ID(N'[dbo].[chatbot_messages]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_conversation]
    ON [dbo].[chatbot_messages] ([conversationId], [isCurrent], [createdAt] ASC);
    PRINT 'Index [IX_chatbot_messages_conversation] created.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_messages_user' AND object_id = OBJECT_ID(N'[dbo].[chatbot_messages]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_user]
    ON [dbo].[chatbot_messages] ([userId], [createdAt] DESC);
    PRINT 'Index [IX_chatbot_messages_user] created.';
END
GO

-- ----------------------------------------------------------------------------
-- 3. Table: chatbot_shares
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_shares]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[chatbot_shares] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [shareToken] NVARCHAR(64) NOT NULL UNIQUE,
        [conversationId] NVARCHAR(64) NULL,
        [messageId] NVARCHAR(64) NULL,
        [userId] INT NOT NULL,
        [title] NVARCHAR(255) NOT NULL,
        [snapshot] NVARCHAR(MAX) NOT NULL, -- Server-generated JSON snapshot (period, asOfDate, messages)
        [isRevoked] BIT NOT NULL DEFAULT 0,
        [expiresAt] DATETIME NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE(),
        [revokedAt] DATETIME NULL
    );

    PRINT 'Table [dbo].[chatbot_shares] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_shares] already exists.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_shares_token' AND object_id = OBJECT_ID(N'[dbo].[chatbot_shares]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_token]
    ON [dbo].[chatbot_shares] ([shareToken], [isRevoked]);
    PRINT 'Index [IX_chatbot_shares_token] created.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_shares_user' AND object_id = OBJECT_ID(N'[dbo].[chatbot_shares]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_user]
    ON [dbo].[chatbot_shares] ([userId], [createdAt] DESC);
    PRINT 'Index [IX_chatbot_shares_user] created.';
END
GO

-- ----------------------------------------------------------------------------
-- 4. Table: chatbot_recent_entities
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_recent_entities]') AND type in (N'U'))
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

    PRINT 'Table [dbo].[chatbot_recent_entities] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_recent_entities] already exists.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_chatbot_recent_entities_user_lastUsed' AND object_id = OBJECT_ID(N'[dbo].[chatbot_recent_entities]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_chatbot_recent_entities_user_lastUsed]
    ON [dbo].[chatbot_recent_entities] ([userId], [lastUsedAt] DESC);
    PRINT 'Index [IX_chatbot_recent_entities_user_lastUsed] created.';
END
GO
