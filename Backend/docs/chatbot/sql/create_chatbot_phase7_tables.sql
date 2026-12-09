-- ============================================================================
-- Script: create_chatbot_phase7_tables.sql
-- Description: Creates chatbot_conversations, chatbot_messages, and chatbot_shares
--              tables for Nexora Chatbot Phase 7 (Conversation Management)
-- ============================================================================

-- 1. Table: chatbot_conversations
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

    CREATE NONCLUSTERED INDEX [IX_chatbot_conversations_user]
    ON [dbo].[chatbot_conversations] ([userId], [isDeleted], [isPinned] DESC, [updatedAt] DESC);

    PRINT 'Table [dbo].[chatbot_conversations] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_conversations] already exists.';
END
GO

-- 2. Table: chatbot_messages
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
        [intent] NVARCHAR(100) NULL,
        [version] INT NOT NULL DEFAULT 1,
        [parentMessageId] NVARCHAR(64) NULL,
        [isCurrent] BIT NOT NULL DEFAULT 1,
        [feedback] NVARCHAR(20) NULL, -- 'thumbs_up' | 'thumbs_down' | NULL
        [feedbackNotes] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE()
    );

    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_conversation]
    ON [dbo].[chatbot_messages] ([conversationId], [isCurrent], [createdAt] ASC);

    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_user]
    ON [dbo].[chatbot_messages] ([userId], [createdAt] DESC);

    PRINT 'Table [dbo].[chatbot_messages] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_messages] already exists.';
END
GO

-- 3. Table: chatbot_shares
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_shares]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[chatbot_shares] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [shareToken] NVARCHAR(64) NOT NULL UNIQUE,
        [conversationId] NVARCHAR(64) NULL,
        [messageId] NVARCHAR(64) NULL,
        [userId] INT NOT NULL,
        [title] NVARCHAR(255) NOT NULL,
        [snapshot] NVARCHAR(MAX) NOT NULL, -- JSON snapshot of answer/table/KPIs
        [isRevoked] BIT NOT NULL DEFAULT 0,
        [expiresAt] DATETIME NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE(),
        [revokedAt] DATETIME NULL
    );

    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_token]
    ON [dbo].[chatbot_shares] ([shareToken], [isRevoked]);

    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_user]
    ON [dbo].[chatbot_shares] ([userId], [createdAt] DESC);

    PRINT 'Table [dbo].[chatbot_shares] created successfully.';
END
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_shares] already exists.';
END
GO
