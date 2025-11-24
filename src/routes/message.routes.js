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

// ALL ROUTES REQUIRE AUTHENTICATION
router.use(authMiddleware);

router.post('/', validateSendMessage, sendMessage);
router.get('/conversations', getUserConversations);
router.get('/conversation/:otherUserId', getConversation);
router.patch('/:messageId/read', markMessageAsRead);
router.delete('/:messageId', deleteMessage);

module.exports = router;
