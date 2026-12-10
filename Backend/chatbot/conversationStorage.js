/**
 * Conversation Storage & Management Service
 * Phase 7 & Security hardening:
 * - Strict user ownership enforcement (user ID from JWT, never body)
 * - Server-created unguessable GUIDs for conversations and messages
 * - Server-side generated snapshots for shares (ignoring client snapshot)
 * - Message versioning (isCurrent = 0 for superseded versions)
 * - Soft-delete filtering (isDeleted = 0)
 * - Storing payload column in chatbot_messages
 */
const sql = require('mssql');
const crypto = require('crypto');

/**
 * Generate an unguessable unique ID with prefix using cryptographically secure UUID v4
 */
function generateId(prefix = 'msg') {
  return `${prefix}_${crypto.randomUUID()}`;
}

/**
 * Strip HTML tags from a string
 */
function stripHtml(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>?/gm, '').trim();
}

function normalizeConnectionId(connectionId) {
  if (connectionId === null || connectionId === undefined || connectionId === '') return null;
  const parsed = parseInt(connectionId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

const ensuredConnectionColumnPools = new WeakSet();
async function ensureConnectionIdColumn(pool) {
  if (!pool || ensuredConnectionColumnPools.has(pool)) return;
  try {
    await pool.request().query(`
      IF OBJECT_ID(N'[dbo].[chatbot_conversations]', N'U') IS NOT NULL
         AND COL_LENGTH('dbo.chatbot_conversations', 'connectionId') IS NULL
      BEGIN
        ALTER TABLE [dbo].[chatbot_conversations] ADD [connectionId] INT NULL;
      END
    `);
    ensuredConnectionColumnPools.add(pool);
  } catch (err) {
    console.warn('[ConversationStorage] ensureConnectionIdColumn warning:', err.message);
  }
}

/**
 * Ensure a conversation exists; create if not present.
 * - If client sends an ID that does NOT exist: create it for the current user only.
 * - If it exists and belongs to someone else (or is deleted): returns { notFound: true }.
 * - If it exists and belongs to current user: updates updatedAt, returns { convId }.
 * - If client does NOT send an ID: creates a new unguessable GUID for current user.
 */
async function ensureConversation(pool, userId, conversationId, initialPrompt = '', connectionId = null) {
  if (!pool || !userId) return { notFound: true };
  await ensureConnectionIdColumn(pool);
  const uid = parseInt(userId, 10);
  const connId = normalizeConnectionId(connectionId);
  const rawTitle = stripHtml(initialPrompt || 'New Chat').slice(0, 100);
  const title = (rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1)) || 'New Chat';

  try {
    if (conversationId) {
      const checkReq = pool.request();
      checkReq.input('id', sql.NVarChar(64), conversationId);
      const existing = await checkReq.query(`
        SELECT id, userId, isDeleted, connectionId FROM chatbot_conversations WHERE id = @id;
      `);

      if (existing.recordset.length > 0) {
        const row = existing.recordset[0];
        // If it belongs to someone else, or was soft-deleted: NOT FOUND
        if (row.userId !== uid || row.isDeleted === 1 || row.isDeleted === true) {
          return { notFound: true };
        }

        // Exists and belongs to this user: touch updatedAt (and backfill connectionId if missing)
        const updateReq = pool.request();
        updateReq.input('id', sql.NVarChar(64), conversationId);
        updateReq.input('userId', sql.Int, uid);
        updateReq.input('connectionId', sql.Int, connId);
        await updateReq.query(`
          UPDATE chatbot_conversations
          SET updatedAt = GETDATE(),
              connectionId = COALESCE(connectionId, @connectionId)
          WHERE id = @id AND userId = @userId AND isDeleted = 0;
        `);
        return { convId: conversationId };
      } else {
        // Does not exist: create it for current user only
        const insertReq = pool.request();
        insertReq.input('id', sql.NVarChar(64), conversationId);
        insertReq.input('userId', sql.Int, uid);
        insertReq.input('title', sql.NVarChar(255), title);
        insertReq.input('connectionId', sql.Int, connId);
        await insertReq.query(`
          INSERT INTO chatbot_conversations (id, userId, title, connectionId, isPinned, isDeleted, createdAt, updatedAt)
          VALUES (@id, @userId, @title, @connectionId, 0, 0, GETDATE(), GETDATE());
        `);
        return { convId: conversationId };
      }
    } else {
      // Server-created conversation ID must be unguessable GUID
      const newConvId = crypto.randomUUID();
      const insertReq = pool.request();
      insertReq.input('id', sql.NVarChar(64), newConvId);
      insertReq.input('userId', sql.Int, uid);
      insertReq.input('title', sql.NVarChar(255), title);
      insertReq.input('connectionId', sql.Int, connId);
      await insertReq.query(`
        INSERT INTO chatbot_conversations (id, userId, title, connectionId, isPinned, isDeleted, createdAt, updatedAt)
        VALUES (@id, @userId, @title, @connectionId, 0, 0, GETDATE(), GETDATE());
      `);
      return { convId: newConvId };
    }
  } catch (err) {
    console.error('[ConversationStorage] ensureConversation error:', err.message);
    throw err;
  }
}

/**
 * Save a message (user or assistant) to chatbot_messages
 */
async function saveMessage(pool, msg) {
  if (!pool || !msg || !msg.conversationId) return null;
  const msgId = msg.id || generateId(msg.role === 'user' ? 'usr' : 'bot');
  const uid = parseInt(msg.userId, 10) || 1;
  const role = msg.role || 'assistant';
  const content = String(msg.content || '');
  const tableData = msg.table ? JSON.stringify(msg.table) : (msg.tableData ? JSON.stringify(msg.tableData) : null);
  const keyMetrics = msg.keyMetrics ? JSON.stringify(msg.keyMetrics) : null;
  const spec = msg.spec ? JSON.stringify(msg.spec) : null;
  const payload = msg.payload ? JSON.stringify(msg.payload) : (msg.spec ? JSON.stringify(msg.spec) : null);
  const intent = msg.intent || null;
  const version = parseInt(msg.version, 10) || 1;
  const parentId = msg.parentMessageId || null;
  const isCurrent = msg.isCurrent !== undefined ? (msg.isCurrent ? 1 : 0) : 1;

  try {
    const req = pool.request();
    req.input('id', sql.NVarChar(64), msgId);
    req.input('conversationId', sql.NVarChar(64), msg.conversationId);
    req.input('userId', sql.Int, uid);
    req.input('role', sql.NVarChar(20), role);
    req.input('content', sql.NVarChar(sql.MAX), content);
    req.input('tableData', sql.NVarChar(sql.MAX), tableData);
    req.input('keyMetrics', sql.NVarChar(sql.MAX), keyMetrics);
    req.input('spec', sql.NVarChar(sql.MAX), spec);
    req.input('payload', sql.NVarChar(sql.MAX), payload);
    req.input('intent', sql.NVarChar(100), intent);
    req.input('version', sql.Int, version);
    req.input('parentMessageId', sql.NVarChar(64), parentId);
    req.input('isCurrent', sql.Bit, isCurrent);

    await req.query(`
      INSERT INTO chatbot_messages 
        (id, conversationId, userId, role, content, tableData, keyMetrics, spec, payload, intent, version, parentMessageId, isCurrent, createdAt)
      VALUES 
        (@id, @conversationId, @userId, @role, @content, @tableData, @keyMetrics, @spec, @payload, @intent, @version, @parentMessageId, @isCurrent, GETDATE());

      UPDATE chatbot_conversations
      SET updatedAt = GETDATE()
      WHERE id = @conversationId AND userId = @userId AND isDeleted = 0;
    `);

    return msgId;
  } catch (err) {
    console.error('[ConversationStorage] saveMessage error:', err.message);
    return null;
  }
}

/**
 * Fetch all conversations for a user (excluding soft-deleted),
 * scoped to the selected database connectionId when provided.
 */
async function getUserConversations(pool, userId, connectionId = null) {
  if (!pool || !userId) return [];
  await ensureConnectionIdColumn(pool);
  const uid = parseInt(userId, 10);
  const connId = normalizeConnectionId(connectionId);

  const req = pool.request();
  req.input('userId', sql.Int, uid);
  if (connId !== null) {
    req.input('connectionId', sql.Int, connId);
  }

  const connFilter = connId !== null
    ? 'AND c.connectionId = @connectionId'
    : 'AND c.connectionId IS NULL';

  const res = await req.query(`
    SELECT 
      c.id,
      c.title,
      c.connectionId,
      c.isPinned,
      c.createdAt,
      c.updatedAt,
      (SELECT COUNT(*) FROM chatbot_messages m WHERE m.conversationId = c.id AND m.isCurrent = 1 AND m.userId = @userId) AS messageCount,
      (SELECT TOP 1 m.content FROM chatbot_messages m WHERE m.conversationId = c.id AND m.isCurrent = 1 AND m.userId = @userId ORDER BY m.createdAt DESC) AS lastSnippet
    FROM chatbot_conversations c
    WHERE c.userId = @userId 
      AND c.isDeleted = 0
      ${connFilter}
      AND EXISTS (SELECT 1 FROM chatbot_messages m WHERE m.conversationId = c.id AND m.isCurrent = 1 AND m.userId = @userId)
    ORDER BY c.isPinned DESC, c.updatedAt DESC;
  `);

  return res.recordset
    .filter(row => row.messageCount > 0)
    .map(row => ({
      id: row.id,
      title: row.title,
      connectionId: row.connectionId ?? null,
      isPinned: Boolean(row.isPinned),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      messageCount: row.messageCount,
      lastSnippet: row.lastSnippet || ''
    }));
}

/**
 * Fetch a single conversation and its active messages (user ownership strictly enforced)
 */
async function getConversationById(pool, userId, conversationId) {
  if (!pool || !userId || !conversationId) return null;
  const uid = parseInt(userId, 10);

  const convReq = pool.request();
  convReq.input('userId', sql.Int, uid);
  convReq.input('id', sql.NVarChar(64), conversationId);

  const convRes = await convReq.query(`
    SELECT id, title, isPinned, createdAt, updatedAt
    FROM chatbot_conversations
    WHERE id = @id AND userId = @userId AND isDeleted = 0;
  `);

  if (convRes.recordset.length === 0) {
    return null;
  }

  const conv = convRes.recordset[0];

  const msgReq = pool.request();
  msgReq.input('conversationId', sql.NVarChar(64), conversationId);
  msgReq.input('userId', sql.Int, uid);

  // Fetch all messages (active and previous versions)
  const msgRes = await msgReq.query(`
    SELECT 
      id, role, content, tableData, keyMetrics, spec, payload, intent, version, parentMessageId, isCurrent, feedback, feedbackNotes, createdAt
    FROM chatbot_messages
    WHERE conversationId = @conversationId AND userId = @userId
    ORDER BY createdAt ASC;
  `);

  const rawMessages = msgRes.recordset.map(m => {
    let parsedTable = null;
    let parsedKeyMetrics = null;
    let parsedSuggestions = null;
    let parsedGeneratedQuery = null;
    try { if (m.tableData) parsedTable = JSON.parse(m.tableData); } catch (e) {}
    try { if (m.keyMetrics) parsedKeyMetrics = JSON.parse(m.keyMetrics); } catch (e) {}
    try {
      if (m.payload) {
        const p = JSON.parse(m.payload);
        if (p.suggestions) parsedSuggestions = p.suggestions;
        if (p.generatedQuery) parsedGeneratedQuery = p.generatedQuery;
      }
    } catch (e) {}
    if (!parsedGeneratedQuery && m.spec) {
      try {
        const s = JSON.parse(m.spec);
        if (s && s.generatedQuery) parsedGeneratedQuery = s.generatedQuery;
      } catch (e) {}
    }

    return {
      id: m.id,
      role: m.role,
      content: m.content,
      table: parsedTable,
      keyMetrics: parsedKeyMetrics,
      suggestions: parsedSuggestions,
      generatedQuery: parsedGeneratedQuery,
      intent: m.intent,
      version: m.version,
      parentMessageId: m.parentMessageId,
      isCurrent: Boolean(m.isCurrent),
      feedback: m.feedback,
      createdAt: m.createdAt
    };
  });

  const allUserMsgs = rawMessages.filter(m => m.role === 'user');
  const allAssistantMsgs = rawMessages.filter(m => m.role === 'assistant');
  const userMsgMap = new Map();
  allUserMsgs.forEach(u => userMsgMap.set(u.id, u));

  function getRootUserMsgId(u) {
    let curr = u;
    while (curr && curr.parentMessageId && userMsgMap.has(curr.parentMessageId)) {
      curr = userMsgMap.get(curr.parentMessageId);
    }
    return curr.id;
  }

  const turnRoots = [];
  const turnsMap = new Map();

  allUserMsgs.forEach(u => {
    const rootId = getRootUserMsgId(u);
    if (!turnsMap.has(rootId)) {
      turnsMap.set(rootId, []);
      turnRoots.push(rootId);
    }
    turnsMap.get(rootId).push(u);
  });

  const messages = [];

  for (const rootId of turnRoots) {
    const versions = turnsMap.get(rootId);
    versions.sort((a, b) => (a.version || 1) - (b.version || 1));

    // Attach replyChain to each user version
    versions.forEach(uv => {
      uv.replyChain = allAssistantMsgs.filter(a => a.parentMessageId === uv.id);
      uv.replyChain.sort((a, b) => (a.version || 1) - (b.version || 1));
    });

    // Active user version: the one marked with isCurrent = 1, or the latest
    const activeUserMsg = versions.find(v => v.isCurrent) || versions[versions.length - 1];
    const userVersionIndex = versions.indexOf(activeUserMsg);

    const formattedUserMsg = {
      ...activeUserMsg,
      currentVersionIndex: userVersionIndex,
      versions: versions.map(v => ({
        id: v.id,
        version: v.version || 1,
        content: v.content,
        replyChain: v.replyChain.map(r => ({
          id: r.id,
          role: r.role,
          content: r.content,
          table: r.table,
          keyMetrics: r.keyMetrics,
          suggestions: r.suggestions,
          generatedQuery: r.generatedQuery || null,
          intent: r.intent,
          version: r.version || 1,
          isCurrent: r.isCurrent,
          createdAt: r.createdAt
        }))
      }))
    };

    messages.push(formattedUserMsg);

    // Active assistant reply under the active user version
    const replyChain = activeUserMsg.replyChain || [];
    if (replyChain.length > 0) {
      const activeAssistantMsg = replyChain.find(r => r.isCurrent) || replyChain[replyChain.length - 1];
      const assistantVersionIndex = replyChain.indexOf(activeAssistantMsg);

      const formattedAssistantMsg = {
        ...activeAssistantMsg,
        currentVersionIndex: assistantVersionIndex,
        versions: replyChain.map(r => ({
          id: r.id,
          version: r.version || 1,
          content: r.content,
          table: r.table,
          keyMetrics: r.keyMetrics,
          suggestions: r.suggestions,
          generatedQuery: r.generatedQuery || null,
          intent: r.intent,
          isCurrent: r.isCurrent,
          createdAt: r.createdAt
        }))
      };

      messages.push(formattedAssistantMsg);
    }
  }

  return {
    conversation: {
      id: conv.id,
      title: conv.title,
      isPinned: Boolean(conv.isPinned),
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt
    },
    messages
  };
}

/**
 * Switch active version of a message strictly verifying ownership
 */
async function setActiveMessageVersion(pool, userId, messageId) {
  if (!pool || !userId || !messageId) return false;
  const uid = parseInt(userId, 10);

  const msg = await getMessageById(pool, uid, messageId);
  if (!msg) return false;

  const convId = msg.conversationId;

  if (msg.role === 'user') {
    const allMsgsRes = await pool.request()
      .input('convId', sql.NVarChar(64), convId)
      .input('userId', sql.Int, uid)
      .query(`
        SELECT id, parentMessageId
        FROM chatbot_messages
        WHERE conversationId = @convId AND userId = @userId AND role = 'user';
      `);

    const userMsgMap = new Map();
    allMsgsRes.recordset.forEach(u => userMsgMap.set(u.id, u));

    function getRootUserMsgId(u) {
      let curr = u;
      while (curr && curr.parentMessageId && userMsgMap.has(curr.parentMessageId)) {
        curr = userMsgMap.get(curr.parentMessageId);
      }
      return curr.id;
    }

    const targetRootId = getRootUserMsgId(msg);
    const chainIds = allMsgsRes.recordset
      .filter(u => getRootUserMsgId(u) === targetRootId)
      .map(u => u.id);

    // Set isCurrent for user messages
    for (const id of chainIds) {
      await pool.request()
        .input('id', sql.NVarChar(64), id)
        .input('isCurrent', sql.Bit, id === messageId ? 1 : 0)
        .query('UPDATE chatbot_messages SET isCurrent = @isCurrent WHERE id = @id');
    }

    // Set isCurrent for assistant replies of this chain
    for (const id of chainIds) {
      const isTarget = (id === messageId);
      await pool.request()
        .input('parentId', sql.NVarChar(64), id)
        .input('isCurrent', sql.Bit, isTarget ? 1 : 0)
        .query('UPDATE chatbot_messages SET isCurrent = @isCurrent WHERE parentMessageId = @parentId');
    }

    return true;
  } else if (msg.role === 'assistant') {
    const parentId = msg.parentMessageId;
    if (parentId) {
      await pool.request()
        .input('parentId', sql.NVarChar(64), parentId)
        .query('UPDATE chatbot_messages SET isCurrent = 0 WHERE parentMessageId = @parentId');
      await pool.request()
        .input('id', sql.NVarChar(64), messageId)
        .query('UPDATE chatbot_messages SET isCurrent = 1 WHERE id = @id');
    } else {
      await pool.request()
        .input('id', sql.NVarChar(64), messageId)
        .query('UPDATE chatbot_messages SET isCurrent = 1 WHERE id = @id');
    }
    return true;
  }

  return false;
}

/**
 * Create a new empty conversation with unguessable GUID
 */
async function createConversation(pool, userId, title = 'New Chat', connectionId = null) {
  if (!pool || !userId) throw new Error('User required');
  await ensureConnectionIdColumn(pool);
  const uid = parseInt(userId, 10);
  const connId = normalizeConnectionId(connectionId);
  const convId = crypto.randomUUID();
  const cleanTitle = stripHtml(title || 'New Chat').slice(0, 100) || 'New Chat';

  const req = pool.request();
  req.input('id', sql.NVarChar(64), convId);
  req.input('userId', sql.Int, uid);
  req.input('title', sql.NVarChar(255), cleanTitle);
  req.input('connectionId', sql.Int, connId);

  await req.query(`
    INSERT INTO chatbot_conversations (id, userId, title, connectionId, isPinned, isDeleted, createdAt, updatedAt)
    VALUES (@id, @userId, @title, @connectionId, 0, 0, GETDATE(), GETDATE());
  `);

  return {
    id: convId,
    title: cleanTitle,
    connectionId: connId,
    isPinned: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Update conversation (rename or pin/unpin) strictly checking ownership and soft delete
 */
async function updateConversation(pool, userId, conversationId, updates) {
  if (!pool || !userId || !conversationId) return null;
  const uid = parseInt(userId, 10);
  const { title, isPinned } = updates || {};

  const req = pool.request();
  req.input('id', sql.NVarChar(64), conversationId);
  req.input('userId', sql.Int, uid);

  let setClauses = ['updatedAt = GETDATE()'];
  if (title !== undefined) {
    req.input('title', sql.NVarChar(255), stripHtml(String(title)).slice(0, 100));
    setClauses.push('title = @title');
  }
  if (isPinned !== undefined) {
    req.input('isPinned', sql.Bit, isPinned ? 1 : 0);
    setClauses.push('isPinned = @isPinned');
  }

  const query = `
    UPDATE chatbot_conversations
    SET ${setClauses.join(', ')}
    WHERE id = @id AND userId = @userId AND isDeleted = 0;

    SELECT id, title, isPinned, createdAt, updatedAt
    FROM chatbot_conversations
    WHERE id = @id AND userId = @userId AND isDeleted = 0;
  `;

  const res = await req.query(query);
  return res.recordset[0] || null;
}

/**
 * Soft delete a conversation strictly checking ownership
 */
async function deleteConversation(pool, userId, conversationId) {
  if (!pool || !userId || !conversationId) return false;
  const uid = parseInt(userId, 10);

  const req = pool.request();
  req.input('id', sql.NVarChar(64), conversationId);
  req.input('userId', sql.Int, uid);

  const res = await req.query(`
    UPDATE chatbot_conversations
    SET isDeleted = 1, updatedAt = GETDATE()
    WHERE id = @id AND userId = @userId AND isDeleted = 0;
  `);

  return res.rowsAffected[0] > 0;
}

/**
 * Retrieve the last turn's spec/intent for a conversation from the DB
 * for robust follow-up resolution (uses only isCurrent = 1 and isDeleted = 0)
 */
async function getLastTurnFromDb(pool, conversationId) {
  if (!pool || !conversationId) return null;

  try {
    const req = pool.request();
    req.input('conversationId', sql.NVarChar(64), conversationId);

    const res = await req.query(`
      SELECT TOP 1 m.role, m.content, m.spec, m.payload, m.intent
      FROM chatbot_messages m
      INNER JOIN chatbot_conversations c ON c.id = m.conversationId
      WHERE m.conversationId = @conversationId 
        AND m.role = 'assistant' 
        AND m.isCurrent = 1 
        AND c.isDeleted = 0
        AND ((m.spec IS NOT NULL AND LEN(LTRIM(RTRIM(m.spec))) > 2)
          OR (m.payload IS NOT NULL AND LEN(LTRIM(RTRIM(m.payload))) > 2))
      ORDER BY m.createdAt DESC;
    `);

    if (res.recordset.length === 0) return null;

    const row = res.recordset[0];
    const specRaw = row.spec || row.payload;
    if (specRaw) {
      try {
        const parsedSpec = JSON.parse(specRaw);
        return {
          spec: parsedSpec,
          intent: row.intent,
          content: row.content
        };
      } catch (e) {}
    }
  } catch (err) {
    console.error('[ConversationStorage] getLastTurnFromDb error:', err.message);
  }

  return null;
}

/**
 * Save thumbs up / thumbs down feedback (only for message owned by user)
 */
async function saveFeedback(pool, userId, messageId, feedback, notes = '') {
  if (!pool || !userId || !messageId) return false;
  const uid = parseInt(userId, 10);
  const validFeedback = ['thumbs_up', 'thumbs_down', 'none'].includes(feedback) ? feedback : 'none';

  const req = pool.request();
  req.input('id', sql.NVarChar(64), messageId);
  req.input('userId', sql.Int, uid);
  req.input('feedback', sql.NVarChar(20), validFeedback);
  req.input('notes', sql.NVarChar(sql.MAX), stripHtml(String(notes || '')));

  const res = await req.query(`
    UPDATE m
    SET m.feedback = @feedback,
        m.feedbackNotes = @notes
    FROM chatbot_messages m
    INNER JOIN chatbot_conversations c ON c.id = m.conversationId
    WHERE m.id = @id AND m.userId = @userId AND c.userId = @userId AND c.isDeleted = 0;
  `);

  return res.rowsAffected[0] > 0;
}

/**
 * Create a read-only share link snapshot built strictly ON THE SERVER
 * from stored messages of a conversation the user owns.
 * Any client-sent snapshot is completely ignored.
 */
async function createShare(pool, userId, { conversationId, messageId, title, expiresInHours }) {
  if (!pool || !userId) throw new Error('User required');
  const uid = parseInt(userId, 10);
  if (!conversationId) {
    return { notFound: true, error: 'Conversation ID is required.' };
  }

  // 1. Verify conversation belongs to user and is not soft-deleted
  const convReq = pool.request();
  convReq.input('id', sql.NVarChar(64), conversationId);
  convReq.input('userId', sql.Int, uid);
  const convRes = await convReq.query(`
    SELECT id, title, isPinned, createdAt, updatedAt
    FROM chatbot_conversations
    WHERE id = @id AND userId = @userId AND isDeleted = 0;
  `);

  if (convRes.recordset.length === 0) {
    return { notFound: true, error: 'Conversation not found or unauthorized.' };
  }

  const conv = convRes.recordset[0];

  // 2. Query active stored messages
  const msgReq = pool.request();
  msgReq.input('conversationId', sql.NVarChar(64), conversationId);
  msgReq.input('userId', sql.Int, uid);

  let msgQuery = `
    SELECT id, role, content, tableData, keyMetrics, spec, payload, intent, version, createdAt
    FROM chatbot_messages
    WHERE conversationId = @conversationId AND userId = @userId AND isCurrent = 1
  `;

  if (messageId) {
    msgReq.input('messageId', sql.NVarChar(64), messageId);
    msgQuery += ` AND id = @messageId`;
  }
  msgQuery += ` ORDER BY createdAt ASC;`;

  const msgRes = await msgReq.query(msgQuery);
  if (msgRes.recordset.length === 0) {
    return { notFound: true, error: 'Message not found in conversation.' };
  }

  let messagesToInclude = msgRes.recordset;

  // If a single assistant message was selected, include its preceding user prompt
  if (messageId && messagesToInclude.length === 1 && messagesToInclude[0].role === 'assistant') {
    const prevQReq = pool.request();
    prevQReq.input('conversationId', sql.NVarChar(64), conversationId);
    prevQReq.input('userId', sql.Int, uid);
    prevQReq.input('beforeDate', sql.DateTime, messagesToInclude[0].createdAt);
    const prevRes = await prevQReq.query(`
      SELECT TOP 1 id, role, content, createdAt
      FROM chatbot_messages
      WHERE conversationId = @conversationId AND userId = @userId AND role = 'user' AND createdAt <= @beforeDate
      ORDER BY createdAt DESC;
    `);
    if (prevRes.recordset.length > 0) {
      messagesToInclude = [prevRes.recordset[0], ...messagesToInclude];
    }
  }

  // 3. Extract Period and As-of date from the message(s)
  let period = null;
  let asOfDate = null;

  for (const m of messagesToInclude) {
    if (m.role === 'assistant') {
      // Check spec/payload
      const specRaw = m.spec || m.payload;
      if (specRaw) {
        try {
          const parsedSpec = JSON.parse(specRaw);
          if (parsedSpec.period) {
            if (typeof parsedSpec.period === 'string') period = parsedSpec.period;
            else if (parsedSpec.period.label) period = parsedSpec.period.label;
            else if (parsedSpec.period.from && parsedSpec.period.to) {
              period = `${parsedSpec.period.from} to ${parsedSpec.period.to}`;
            }
          }
        } catch (e) {}
      }
      // Check keyMetrics
      if (m.keyMetrics) {
        try {
          const km = JSON.parse(m.keyMetrics);
          if (!period && km.period) period = km.period;
          if (!asOfDate && (km.asOfDate || km.asOf)) asOfDate = km.asOfDate || km.asOf;
        } catch (e) {}
      }
      // Extract from content text
      if (m.content) {
        const asOfMatch = m.content.match(/\(as of ([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})\)/i)
          || m.content.match(/as of ([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})/i)
          || m.content.match(/as-of ([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})/i);
        if (asOfMatch && !asOfDate) {
          asOfDate = asOfMatch[1];
        }

        const periodMatch = m.content.match(/(?:between|from|financial year)\s+([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4}\s+to\s+[0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})/i);
        if (periodMatch && !period) {
          period = periodMatch[1];
        }
      }
    }
  }

  // Fallback defaults
  if (!asOfDate) {
    const d = new Date();
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    asOfDate = `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
  }
  if (!period) {
    period = 'Current Financial Year';
  }

  // 4. Build server-side snapshot
  const parsedMessages = messagesToInclude.map(m => {
    let table = null;
    let keyMetrics = null;
    try { if (m.tableData) table = JSON.parse(m.tableData); } catch (e) {}
    try { if (m.keyMetrics) keyMetrics = JSON.parse(m.keyMetrics); } catch (e) {}
    return {
      id: m.id,
      role: m.role,
      content: m.content,
      table,
      keyMetrics,
      intent: m.intent,
      createdAt: m.createdAt
    };
  });

  const rawTitle = stripHtml(title || conv.title || 'Nexora ERP Chatbot Snapshot').slice(0, 100);
  const shareTitle = rawTitle || 'Nexora ERP Chatbot Snapshot';

  const snapshot = {
    conversationId: conv.id,
    conversationTitle: conv.title,
    title: shareTitle,
    period,
    asOfDate,
    createdAt: new Date().toISOString(),
    messages: parsedMessages
  };

  const token = crypto.randomBytes(24).toString('hex');
  const expHours = parseInt(expiresInHours, 10) || 168; // 7 days
  const expiresAt = new Date(Date.now() + expHours * 3600 * 1000);

  const shareReq = pool.request();
  shareReq.input('token', sql.NVarChar(64), token);
  shareReq.input('conversationId', sql.NVarChar(64), conversationId);
  shareReq.input('messageId', sql.NVarChar(64), messageId || null);
  shareReq.input('userId', sql.Int, uid);
  shareReq.input('title', sql.NVarChar(255), shareTitle);
  shareReq.input('snapshot', sql.NVarChar(sql.MAX), JSON.stringify(snapshot));
  shareReq.input('expiresAt', sql.DateTime, expiresAt);

  await shareReq.query(`
    INSERT INTO chatbot_shares
      (shareToken, conversationId, messageId, userId, title, snapshot, isRevoked, expiresAt, createdAt)
    VALUES
      (@token, @conversationId, @messageId, @userId, @title, @snapshot, 0, @expiresAt, GETDATE());
  `);

  return {
    shareToken: token,
    title: shareTitle,
    period,
    asOfDate,
    expiresAt,
    createdAt: new Date(),
    snapshot
  };
}

/**
 * Fetch a shared snapshot by token (read-only for logged-in ERP users)
 * Returns status 410 for revoked or expired links.
 */
async function getShareByToken(pool, token) {
  if (!pool || !token) return null;

  const req = pool.request();
  req.input('token', sql.NVarChar(64), token);

  const res = await req.query(`
    SELECT 
      s.shareToken,
      s.title,
      s.snapshot,
      s.isRevoked,
      s.expiresAt,
      s.createdAt,
      s.userId,
      u.name AS sharedByName
    FROM chatbot_shares s
    LEFT JOIN users u ON u.id = s.userId
    WHERE s.shareToken = @token;
  `);

  if (res.recordset.length === 0) return null;

  const row = res.recordset[0];
  if (row.isRevoked) {
    return { status: 410, error: 'revoked', message: 'This shared link has been revoked by the owner.' };
  }
  if (row.expiresAt && new Date(row.expiresAt) < new Date()) {
    return { status: 410, error: 'expired', message: 'This shared link has expired.' };
  }

  let parsedSnapshot = null;
  try {
    parsedSnapshot = JSON.parse(row.snapshot);
  } catch (e) {
    parsedSnapshot = row.snapshot;
  }

  return {
    shareToken: row.shareToken,
    title: row.title,
    period: parsedSnapshot?.period || null,
    asOfDate: parsedSnapshot?.asOfDate || null,
    snapshot: parsedSnapshot,
    sharedBy: row.sharedByName || 'ERP User',
    createdAt: row.createdAt,
    expiresAt: row.expiresAt
  };
}

/**
 * Revoke a share link (only the creator can revoke)
 */
async function revokeShare(pool, userId, token) {
  if (!pool || !userId || !token) return false;
  const uid = parseInt(userId, 10);

  const req = pool.request();
  req.input('token', sql.NVarChar(64), token);
  req.input('userId', sql.Int, uid);

  const res = await req.query(`
    UPDATE chatbot_shares
    SET isRevoked = 1, revokedAt = GETDATE()
    WHERE shareToken = @token AND userId = @userId;
  `);

  return res.rowsAffected[0] > 0;
}

/**
 * Get message by ID strictly verifying user ownership and non-deleted conversation
 */
async function getMessageById(pool, userId, messageId) {
  if (!pool || !messageId) return null;
  const uid = userId ? parseInt(userId, 10) : null;
  const req = pool.request();
  req.input('id', sql.NVarChar(64), messageId);
  let userCondition = '';
  if (uid) {
    req.input('userId', sql.Int, uid);
    userCondition = 'AND m.userId = @userId AND c.userId = @userId AND c.isDeleted = 0';
  }
  const res = await req.query(`
    SELECT m.* 
    FROM chatbot_messages m
    INNER JOIN chatbot_conversations c ON c.id = m.conversationId
    WHERE m.id = @id ${userCondition};
  `);
  return res.recordset[0] || null;
}

/**
 * Mark a message as superseded (isCurrent = 0)
 */
async function archiveMessage(pool, messageId) {
  if (!pool || !messageId) return;
  const req = pool.request();
  req.input('id', sql.NVarChar(64), messageId);
  await req.query(`UPDATE chatbot_messages SET isCurrent = 0 WHERE id = @id;`);
}

/**
 * Mark all child messages responding to this message as superseded (isCurrent = 0)
 */
async function archiveChildMessages(pool, parentMessageId) {
  if (!pool || !parentMessageId) return;
  const req = pool.request();
  req.input('parentId', sql.NVarChar(64), parentMessageId);
  await req.query(`UPDATE chatbot_messages SET isCurrent = 0 WHERE parentMessageId = @parentId;`);
}

/**
 * Find the latest user message in a conversation before a given date/time
 */
async function getPreviousUserMessageContent(pool, conversationId, beforeDate) {
  if (!pool || !conversationId) return '';
  const req = pool.request();
  req.input('conversationId', sql.NVarChar(64), conversationId);
  let dateClause = '';
  if (beforeDate) {
    req.input('beforeDate', sql.DateTime, new Date(beforeDate));
    dateClause = 'AND createdAt <= @beforeDate';
  }
  const res = await req.query(`
    SELECT TOP 1 content FROM chatbot_messages
    WHERE conversationId = @conversationId AND role = 'user' ${dateClause}
    ORDER BY createdAt DESC;
  `);
  return res.recordset[0]?.content || '';
}

module.exports = {
  generateId,
  stripHtml,
  ensureConversation,
  saveMessage,
  getUserConversations,
  getConversationById,
  createConversation,
  updateConversation,
  deleteConversation,
  getLastTurnFromDb,
  saveFeedback,
  createShare,
  getShareByToken,
  revokeShare,
  getMessageById,
  archiveMessage,
  archiveChildMessages,
  getPreviousUserMessageContent,
  setActiveMessageVersion
};
