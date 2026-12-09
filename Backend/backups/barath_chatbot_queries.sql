-- Script: docs/chatbot/sql/create_chatbot_recent_entities.sql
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

    CREATE NONCLUSTERED INDEX [IX_chatbot_recent_entities_user_lastUsed]
    ON [dbo].[chatbot_recent_entities] ([userId], [lastUsedAt] DESC);

    PRINT 'Table [dbo].[chatbot_recent_entities] created successfully.';
END




------------------------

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
END

-- 2. Table: chatbot_messages
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[chatbot_messages]') AND type in (N'U'))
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
        [intent] NVARCHAR(100) NULL,
        [version] INT NOT NULL DEFAULT 1,
        [parentMessageId] NVARCHAR(64) NULL,
        [isCurrent] BIT NOT NULL DEFAULT 1,
        [feedback] NVARCHAR(20) NULL,
        [feedbackNotes] NVARCHAR(MAX) NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE()
    );

    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_conversation]
    ON [dbo].[chatbot_messages] ([conversationId], [isCurrent], [createdAt] ASC);

    CREATE NONCLUSTERED INDEX [IX_chatbot_messages_user]
    ON [dbo].[chatbot_messages] ([userId], [createdAt] DESC);
END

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
        [snapshot] NVARCHAR(MAX) NOT NULL,
        [isRevoked] BIT NOT NULL DEFAULT 0,
        [expiresAt] DATETIME NULL,
        [createdAt] DATETIME NOT NULL DEFAULT GETDATE(),
        [revokedAt] DATETIME NULL
    );

    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_token]
    ON [dbo].[chatbot_shares] ([shareToken], [isRevoked]);

    CREATE NONCLUSTERED INDEX [IX_chatbot_shares_user]
    ON [dbo].[chatbot_shares] ([userId], [createdAt] DESC);
END
