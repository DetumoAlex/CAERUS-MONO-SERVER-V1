const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getConversation,
  getUserConversations,
  markMessageAsRead,
  deleteMessage,
} = require('../controllers/message.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { validateSendMessage } = require('../validations/message.validation');

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "✅ Message service is alive",
    service: "messages",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    headers: {
      userId: req.headers["x-user-id"] || null,
      userEmail: req.headers["x-user-email"] || null,
      userRole: req.headers["x-user-role"] || null,
    },
  });
});

// ALL ROUTES REQUIRE AUTHENTICATION
router.use(authMiddleware);

router.post('/', validateSendMessage, sendMessage);
router.get('/conversations', getUserConversations);
router.get('/conversation/:otherUserId', getConversation);
router.patch('/:messageId/read', markMessageAsRead);
router.delete('/:messageId', deleteMessage);

module.exports = router;
