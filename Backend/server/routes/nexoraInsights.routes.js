/**
 * Nexora Enterprise Insights Routes
 */
const { verifyToken } = require('../middleware/authJwt');
const { requireAllowedChatbotUser } = require('../middleware/chatbotAccess');
const controller = require('../controllers/nexoraInsights.controller');

module.exports = function (app) {
  app.get('/api/nexora-insights/overview', verifyToken, requireAllowedChatbotUser, controller.getOverview);
  app.get('/api/nexora-insights/group/:groupId', verifyToken, requireAllowedChatbotUser, controller.getGroupDetails);
};
