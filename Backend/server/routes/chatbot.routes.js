/**
 * Chatbot Routes for Nexora ERP
 * Phase 7 & Security Hardening: Authenticated conversation management, versioned editing,
 * regeneration, server-side snapshots for sharing, and feedback endpoints.
 */
const { verifyToken } = require('../middleware/authJwt');
const { requireAllowedChatbotUser } = require('../middleware/chatbotAccess');
const chatbotController = require('../controllers/chatbot.controller');

/**
 * Middleware to reject oversized request bodies for chatbot endpoints (> 64KB)
 */
function checkChatbotBodyLimit(req, res, next) {
  const cl = parseInt(req.headers['content-length'], 10);
  if (cl && cl > 65536) {
    return res.status(413).json({ error: 'Request body exceeds maximum allowed size (64KB).' });
  }
  next();
}

module.exports = function (app) {
  // Main natural-language chatbot data-retrieval endpoint
  app.post('/api/chatbot/ask', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.ask);

  // Phase 6: Dynamic recent/random entity suggestion chips
  app.get('/api/chatbot/suggestions/recent', verifyToken, requireAllowedChatbotUser, chatbotController.getSuggestions);
  app.get('/api/chatbot/suggestions', verifyToken, requireAllowedChatbotUser, chatbotController.getSuggestions);

  // Phase 7: Conversations CRUD
  // GET /conversations - list all user conversations
  app.get('/api/chatbot/conversations', verifyToken, requireAllowedChatbotUser, chatbotController.getConversations);
  app.get('/api/conversations', verifyToken, requireAllowedChatbotUser, chatbotController.getConversations);

  // GET /conversations/:id - get conversation details & active messages
  app.get('/api/chatbot/conversations/:id', verifyToken, requireAllowedChatbotUser, chatbotController.getConversationById);
  app.get('/api/conversations/:id', verifyToken, requireAllowedChatbotUser, chatbotController.getConversationById);

  // POST /conversations - create new conversation
  app.post('/api/chatbot/conversations', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.createConversation);
  app.post('/api/conversations', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.createConversation);

  // PATCH /conversations/:id - rename or pin/unpin conversation
  app.patch('/api/chatbot/conversations/:id', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.updateConversation);
  app.patch('/api/conversations/:id', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.updateConversation);

  // DELETE /conversations/:id - soft delete conversation
  app.delete('/api/chatbot/conversations/:id', verifyToken, requireAllowedChatbotUser, chatbotController.deleteConversation);
  app.delete('/api/conversations/:id', verifyToken, requireAllowedChatbotUser, chatbotController.deleteConversation);

  // Phase 7: Message Versioning, Edit & Regenerate
  // POST /messages/:id/edit - saves new version, re-runs it, keeps old version
  app.post('/api/chatbot/messages/:id/edit', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.editMessage);
  app.post('/api/messages/:id/edit', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.editMessage);

  // POST /messages/:id/regenerate - re-runs query for message
  app.post('/api/chatbot/messages/:id/regenerate', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.regenerateMessage);
  app.post('/api/messages/:id/regenerate', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.regenerateMessage);

  // POST /messages/:id/version - switches active version for message and pairs
  app.post('/api/chatbot/messages/:id/version', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.setActiveVersion);
  app.post('/api/messages/:id/version', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.setActiveVersion);

  // Phase 7: Feedback
  // POST /messages/:id/feedback - thumbs_up / thumbs_down feedback
  app.post('/api/chatbot/messages/:id/feedback', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.saveFeedback);
  app.post('/api/messages/:id/feedback', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.saveFeedback);

  // Phase 7: Shares
  // POST /shares - create read-only share link snapshot (built server-side)
  app.post('/api/chatbot/shares', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.createShare);
  app.post('/api/shares', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.createShare);

  // GET /shares/:token - read-only snapshot view for logged-in ERP users
  app.get('/api/chatbot/shares/:token', verifyToken, requireAllowedChatbotUser, chatbotController.getShare);
  app.get('/api/shares/:token', verifyToken, requireAllowedChatbotUser, chatbotController.getShare);

  // DELETE /shares/:token & POST /shares/:token/revoke - revoke share link
  app.delete('/api/chatbot/shares/:token', verifyToken, requireAllowedChatbotUser, chatbotController.revokeShare);
  app.delete('/api/shares/:token', verifyToken, requireAllowedChatbotUser, chatbotController.revokeShare);
  app.post('/api/chatbot/shares/:token/revoke', verifyToken, requireAllowedChatbotUser, chatbotController.revokeShare);
  app.post('/api/shares/:token/revoke', verifyToken, requireAllowedChatbotUser, chatbotController.revokeShare);

  // Table Pagination & Export
  // POST /messages/:id/page - paginate table for message
  app.post('/api/chatbot/messages/:id/page', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.getMessagePage);
  app.post('/api/messages/:id/page', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.getMessagePage);

  // POST /messages/:id/export - export full table (up to 5,000 rows)
  app.post('/api/chatbot/messages/:id/export', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.exportMessageTable);
  app.get('/api/chatbot/messages/:id/export', verifyToken, requireAllowedChatbotUser, chatbotController.exportMessageTable);
  app.post('/api/messages/:id/export', checkChatbotBodyLimit, verifyToken, requireAllowedChatbotUser, chatbotController.exportMessageTable);
  app.get('/api/messages/:id/export', verifyToken, requireAllowedChatbotUser, chatbotController.exportMessageTable);
};
