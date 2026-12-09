/**
 * Logger for Nexora Chatbot
 * Records queries, userId, intent, parameters, duration, and status to DB table and fallback log file.
 */
const fs = require('fs');
const path = require('path');
const sql = require('mssql');

const LOG_FILE = path.join(__dirname, 'chatbot.log');

let tableChecked = null;

async function ensureLogTable(pool) {
  if (tableChecked !== null || !pool) return;
  try {
    const res = await pool.request().query(`
      SELECT 1 FROM sys.tables WHERE name = 'chatbot_logs'
    `);
    tableChecked = Boolean(res.recordset && res.recordset.length > 0);
  } catch (err) {
    tableChecked = false;
  }
}

function sanitizeParams(params) {
  if (!params || typeof params !== 'object') return {};
  const sanitized = {};
  for (const [key, value] of Object.entries(params)) {
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes('token') ||
      lowerKey.includes('jwt') ||
      lowerKey.includes('auth') ||
      lowerKey.includes('secret') ||
      lowerKey.includes('password')
    ) {
      continue; // Never log tokens/secrets
    }
    if (lowerKey === 'message' || lowerKey === 'payload' || lowerKey === 'content' || lowerKey === 'prompt') {
      // Do not log full message payloads; record short snippet only
      sanitized[key] = typeof value === 'string'
        ? value.slice(0, 40) + (value.length > 40 ? '...' : '')
        : '[redacted]';
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

async function logChatbotExecution({ pool, userId, intent, params, durationMs, status, errorMessage }) {
  const sanitizedParams = sanitizeParams(params);
  const logEntry = {
    timestamp: new Date().toISOString(),
    userId: userId || null,
    intent: intent || 'UNKNOWN',
    params: sanitizedParams,
    durationMs: durationMs || 0,
    status: status || 'success',
    error: errorMessage || null
  };

  // 1. Write to DB table
  if (pool) {
    try {
      await ensureLogTable(pool);
      await pool.request()
        .input('userId', sql.Int, userId || null)
        .input('intent', sql.NVarChar(100), intent || 'UNKNOWN')
        .input('params', sql.NVarChar(sql.MAX), JSON.stringify(sanitizedParams || {}))
        .input('durationMs', sql.Int, durationMs || 0)
        .input('status', sql.NVarChar(20), status || 'success')
        .input('errorMessage', sql.NVarChar(sql.MAX), errorMessage || null)
        .query(`
          INSERT INTO chatbot_logs (user_id, intent, params, duration_ms, status, error_message)
          VALUES (@userId, @intent, @params, @durationMs, @status, @errorMessage)
        `);
    } catch (dbErr) {
      // Silently proceed to file log
    }
  }

  // 2. Append to fallback log file
  try {
    fs.appendFileSync(LOG_FILE, JSON.stringify(logEntry) + '\n', 'utf8');
  } catch (fsErr) {
    // Non-blocking
  }
}

function logFlaggedProbing({ pool, userId, text }) {
  const snippet = String(text || '').slice(0, 200).replace(/<[^>]*>?/gm, '').trim();
  const logEntry = {
    timestamp: new Date().toISOString(),
    userId: userId || null,
    flagged: true,
    category: 'PROBING',
    snippet
  };
  try {
    fs.appendFileSync(LOG_FILE, `[FLAGGED_PROBING] ${JSON.stringify(logEntry)}\n`, 'utf8');
  } catch (e) {}

  if (pool) {
    try {
      pool.request()
        .input('userId', sql.Int, userId || null)
        .input('intent', sql.NVarChar(100), 'FLAGGED_PROBING')
        .input('params', sql.NVarChar(sql.MAX), JSON.stringify({ snippet }))
        .input('status', sql.NVarChar(20), 'flagged')
        .query(`
          INSERT INTO chatbot_logs (user_id, intent, params, duration_ms, status, error_message)
          VALUES (@userId, @intent, @params, 0, @status, 'Probing attempt detected')
        `).catch(() => {});
    } catch (e) {}
  }
}

function logQuestionDiagnostics({ originalLength, normalizedText, parserUsed, intent, entity, validationResult, rejectionReason, handler, status, durationMs }) {
  const diagEntry = {
    timestamp: new Date().toISOString(),
    type: 'DIAGNOSTIC',
    origLen: originalLength,
    normText: (normalizedText || '').slice(0, 100),
    parser: parserUsed,
    intent: intent || null,
    entity: entity || null,
    validation: validationResult || 'valid',
    rejection: rejectionReason || null,
    handler: handler || null,
    status: status || 'success',
    durationMs: durationMs || 0
  };
  try {
    fs.appendFileSync(LOG_FILE, JSON.stringify(diagEntry) + '\n', 'utf8');
  } catch (e) {}
}

module.exports = {
  logChatbotExecution,
  logFlaggedProbing,
  logQuestionDiagnostics
};

