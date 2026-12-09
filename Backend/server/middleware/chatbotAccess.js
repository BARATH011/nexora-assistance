/**
 * Route-level chatbot user access middleware.
 * Allows all authenticated users with a valid req.user.id populated by verifyToken.
 */
const ALLOWED_CHATBOT_USER_IDS = new Set([1, 61]);

function requireAllowedChatbotUser(req, res, next) {
  const userId = Number(req?.user?.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(403).json({
      success: false,
      intent: 'FORBIDDEN',
      status: 'forbidden',
      error: 'Forbidden: Valid authenticated user is required for Chatbot access.',
      message: 'Forbidden: Valid authenticated user is required for Chatbot access.'
    });
  }
  return next();
}

module.exports = {
  ALLOWED_CHATBOT_USER_IDS,
  requireAllowedChatbotUser
};
