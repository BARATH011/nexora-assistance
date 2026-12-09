/**
 * Nexora Multi-DB Connections Routes
 */
const { verifyToken } = require('../middleware/authJwt');
const { requireAllowedChatbotUser } = require('../middleware/chatbotAccess');
const controller = require('../controllers/nexoraConnections.controller');

module.exports = function (app) {
  app.get('/api/nexora-connections', verifyToken, requireAllowedChatbotUser, controller.listConnections);
  app.post('/api/nexora-connections', verifyToken, requireAllowedChatbotUser, controller.createConnection);
  app.post('/api/nexora-connections/:id/test', verifyToken, requireAllowedChatbotUser, controller.testConnection);
  app.post('/api/nexora-connections/:id/index', verifyToken, requireAllowedChatbotUser, controller.indexConnectionSchema);
  app.get('/api/nexora-connections/:id/objects', verifyToken, requireAllowedChatbotUser, controller.getConnectionObjects);
  app.delete('/api/nexora-connections/:id', verifyToken, requireAllowedChatbotUser, controller.deleteConnection);
};
