-- ============================================================================
-- Script: create_chatbot_recent_entities.sql
-- Description: Creates table chatbot_recent_entities for Nexora Chatbot Phase 6
-- Columns: userId, entityType, entityCode, entityName, useCount, lastUsedAt
-- ============================================================================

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
ELSE
BEGIN
    PRINT 'Table [dbo].[chatbot_recent_entities] already exists.';
END
