/**
 * Recent Entities & Dynamic Suggestion Chips
 * Phase 6: Tracks user recent entities in chatbot_recent_entities table
 * and builds dynamic chips using real active entities.
 */
const sql = require('mssql');

/**
 * Record or update an entity usage in chatbot_recent_entities
 * @param {object} pool - SQL Server connection pool
 * @param {number|string} userId - User ID
 * @param {string} entityType - 'customer' | 'item' | 'employee' | 'vendor'
 * @param {string} entityCode - Entity code or identifier
 * @param {string} entityName - Entity display name
 */
async function recordEntityUsage(pool, userId, entityType, entityCode, entityName) {
  if (!pool || !entityCode || !entityType) return;
  const uid = parseInt(userId, 10) || 1;
  const code = String(entityCode).trim();
  const name = String(entityName || entityCode).trim().slice(0, 255);
  const type = String(entityType).trim().toLowerCase();

  try {
    const req = pool.request();
    req.input('userId', uid);
    req.input('entityType', type);
    req.input('entityCode', code);
    req.input('entityName', name);

    await req.query(`
      IF EXISTS (
        SELECT 1 FROM chatbot_recent_entities
        WHERE userId = @userId AND entityType = @entityType AND entityCode = @entityCode
      )
      BEGIN
        UPDATE chatbot_recent_entities
        SET useCount = useCount + 1,
            lastUsedAt = GETDATE(),
            entityName = CASE WHEN @entityName <> '' THEN @entityName ELSE entityName END
        WHERE userId = @userId AND entityType = @entityType AND entityCode = @entityCode;
      END
      ELSE
      BEGIN
        INSERT INTO chatbot_recent_entities (userId, entityType, entityCode, entityName, useCount, lastUsedAt)
        VALUES (@userId, @entityType, @entityCode, @entityName, 1, GETDATE());
      END
    `);
  } catch (err) {
    // Non-blocking error logging
    console.error('[RecentEntities] Failed to record entity usage:', err.message);
  }
}

/**
 * Build a natural complete question chip from entity info
 */
function buildQuestionForEntity(entityType, code, name) {
  const label = (name || code || '').trim();
  const type = (entityType || '').toLowerCase();

  switch (type) {
    case 'customer':
      return `Balance of ${label}`;
    case 'item':
      return `Stock of ${label}`;
    case 'employee':
      return `Total sales of ${label} this month`;
    case 'vendor':
    case 'supplier':
      return `Balance of ${label}`;
    default:
      return `Balance of ${label}`;
  }
}

/**
 * Fetch 3-5 suggestion chips for the welcome screen or input toolbar
 * Uses user's recent or frequent entities if available, otherwise random real active entities.
 * @param {object} pool - SQL Server connection pool
 * @param {number|string} userId - User ID
 * @param {number} desiredCount - Desired chips count (3-5, default 5)
 * @returns {Promise<string[]>} Array of complete natural language questions
 */
async function getRecentOrSuggestedChips(pool, userId, desiredCount = 5) {
  const chips = [];
  const count = Math.min(Math.max(desiredCount, 3), 5);
  const uid = parseInt(userId, 10) || null;

  try {
    if (pool && uid) {
      // 1. Fetch user's 5 most recent or most frequent entities (strictly scoped to user)
      const recentReq = pool.request();
      recentReq.input('userId', sql.Int, uid);
      recentReq.input('limit', sql.Int, count);

      const recentRes = await recentReq.query(`
        SELECT TOP (@limit) entityType, entityCode, entityName
        FROM chatbot_recent_entities
        WHERE userId = @userId
        ORDER BY useCount DESC, lastUsedAt DESC;
      `);

      for (const row of recentRes.recordset) {
        const q = buildQuestionForEntity(row.entityType, row.entityCode, row.entityName);
        if (q && !chips.includes(q)) {
          chips.push(q);
        }
      }
    }

    // 2. If user has no history or fewer than count, fill from random real active entities in DB
    if (pool && chips.length < count) {
      // Random active customers
      const custRes = await pool.request().query(`
        SELECT TOP 3 code, name
        FROM businesspartners
        WHERE partner_type = 'Customer'
          AND is_active = 1
          AND name IS NOT NULL
          AND LTRIM(RTRIM(name)) <> ''
        ORDER BY NEWID();
      `);

      for (const c of custRes.recordset) {
        if (chips.length >= count) break;
        const q = `Balance of ${c.name.trim()}`;
        if (!chips.includes(q)) chips.push(q);
      }

      // Random active items
      if (chips.length < count) {
        const itemRes = await pool.request().query(`
          SELECT TOP 2 item_no, name
          FROM items
          WHERE is_active = 1
            AND name IS NOT NULL
            AND LTRIM(RTRIM(name)) <> ''
          ORDER BY NEWID();
        `);

        for (const itm of itemRes.recordset) {
          if (chips.length >= count) break;
          const q = `Stock of ${itm.name.trim()}`;
          if (!chips.includes(q)) chips.push(q);
        }
      }

      // Random active sales employees
      if (chips.length < count) {
        const empRes = await pool.request().query(`
          SELECT TOP 2 first_name, last_name
          FROM employee
          WHERE is_active = 1
            AND first_name IS NOT NULL
            AND LTRIM(RTRIM(first_name)) <> ''
          ORDER BY NEWID();
        `);

        for (const e of empRes.recordset) {
          if (chips.length >= count) break;
          const fullName = [e.first_name, e.last_name].filter(Boolean).join(' ').trim();
          const q = `Total sales of ${fullName} this month`;
          if (!chips.includes(q)) chips.push(q);
        }
      }
    }
  } catch (err) {
    console.error('[RecentEntities] Failed to fetch chips from DB:', err.message);
  }

  // 3. Fallback to standard generic full questions if DB had no rows or error
  const fallbacks = [
    'Top 10 customers by outstanding',
    'Top 5 employees by sales this year',
    'Pending sales orders',
    'Available stock of an item',
    'Pending purchase orders'
  ];

  for (const fb of fallbacks) {
    if (chips.length >= count) break;
    if (!chips.includes(fb)) chips.push(fb);
  }

  return chips.slice(0, count);
}

module.exports = {
  recordEntityUsage,
  getRecentOrSuggestedChips
};
