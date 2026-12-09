/**
 * NexoraAI Chatbot Routes
 * Lightweight proxy/aggregation endpoint for the chatbot's report queries
 * Workstream B: Protected endpoints require authenticated session and tenant verification
 */
const { verifyToken } = require('../middleware/authJwt');
const { requireAllowedChatbotUser } = require('../middleware/chatbotAccess');
const controller = require('../controllers/nexoraai.controller');

module.exports = function (app) {
  // Main chatbot query endpoint (authenticated, tenant-bound, & user-allowlisted)
  app.post('/api/nexoraai/query', verifyToken, requireAllowedChatbotUser, controller.processQuery);

  // Universal AI query endpoint (authenticated, tenant-bound, & user-allowlisted)
  app.post('/api/nexoraai/ask', verifyToken, requireAllowedChatbotUser, controller.askAi);

  // Get all available modules/suggestions
  app.get('/api/nexoraai/modules', controller.getModules);

  // Health check (public informational endpoint)
  app.get('/api/nexoraai/health', (req, res) => {
    res.json({ status: 'ok', message: 'NexoraAI is running', timestamp: new Date().toISOString() });
  });
};
