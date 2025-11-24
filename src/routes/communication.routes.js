const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notification.controller");
const messageController = require("../controllers/message.controller");
const { authenticateUser } = require("../middleware/auth.middleware");

// All routes below are protected
router.use(authenticateUser);

// ========== NOTIFICATION ROUTES ==========
// 📨 Send a new notification (used internally or admin-only)
router.post("/notifications", async (req, res) => {
  try {
    const { userId, type, message, metadata } = req.body;

    const result = await notificationController.sendNotification({ userId, type, message, metadata });
    res.status(201).json({ message: "Notification sent", notification: result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 📥 Get all notifications for the authenticated user
router.get("/notifications", notificationController.getUserNotifications);

// ✅ Mark a notification as read
router.patch("/notifications/:id/read", notificationController.markNotificationAsRead);

// ⚙️ Update notification preferences (email / push)
router.put("/notifications/preferences", notificationController.updateNotificationPreferences);

// ========== MESSAGING ROUTES ==========
// 💬 Send a message to another user
router.post("/messages", messageController.sendMessage);

// 📖 Get conversation between current user and another user
router.get("/messages/conversations/:otherUserId", messageController.getConversation);

// 📝 Get all conversations for the current user
router.get("/messages/conversations", messageController.getUserConversations);

// ✅ Mark a specific message as read
router.patch("/messages/:messageId/read", messageController.markMessageAsRead);

// 🗑️ Delete a message (soft delete)
router.delete("/messages/:messageId", messageController.deleteMessage);

// ========== SHARED ROUTES ==========
router.get('/test', (req, res) => {
  res.json({
    message: '✅ Communication service is alive',
    userId: req.headers['x-user-id'] || null,
    email: req.headers['x-user-email'] || null,
    services: ['notifications', 'messaging']
  });
});

module.exports = router;