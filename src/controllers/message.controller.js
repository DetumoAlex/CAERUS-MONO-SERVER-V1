const Message = require("../models/message.model");
const { getOnlineUsers, sendRealTimeMessage } = require("../utils/socket");

/**
 * Send a message to another user
 */
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const {
      receiverId,
      content,
      messageType = "text",
      metadata = {},
    } = req.body;

    // Validation
    if (!receiverId || !content) {
      return res.status(400).json({
        success: false,
        message: "Receiver ID and content are required",
      });
    }

    if (senderId === receiverId) {
      return res.status(400).json({
        success: false,
        message: "Cannot send message to yourself",
      });
    }

    // Generate conversation ID
    const conversationId = Message.generateConversationId(senderId, receiverId);

    // Create message
    const message = new Message({
      senderId,
      receiverId,
      conversationId,
      content,
      messageType,
      metadata,
    });

    await message.save();

    // Populate sender info
    await message.populate("senderId", "firstName lastName email");

    // Send real-time via Socket.io
    const io = req.app.get("io");
    if (io) {
      const onlineUsers = getOnlineUsers();
      const receiverSocketId = onlineUsers.get(receiverId);

      if (receiverSocketId) {
        message.isDelivered = true;
        await message.save();

        io.to(receiverSocketId).emit("newMessage", {
          messageId: message._id,
          senderId: message.senderId._id,
          senderName: `${message.senderId.firstName} ${message.senderId.lastName}`,
          content: message.content,
          messageType: message.messageType,
          conversationId: message.conversationId,
          timestamp: message.createdAt,
          metadata: message.metadata,
        });

        console.log(`✅ Real-time message sent to user ${receiverId}`);
      } else {
        console.log(`📱 User ${receiverId} is offline, message stored`);
      }
    }

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: {
        messageId: message._id,
        conversationId: message.conversationId,
        isDelivered: message.isDelivered,
      },
    });
  } catch (error) {
    console.error("❌ Error sending message:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

/**
 * Get conversation between two users
 */
const getConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { otherUserId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const conversationId = Message.generateConversationId(userId, otherUserId);

    const messages = await Message.find({
      conversationId,
      deletedAt: null,
    })
      .populate("senderId", "firstName lastName email")
      .populate("receiverId", "firstName lastName email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Mark messages as read
    await Message.updateMany(
      {
        conversationId,
        receiverId: userId,
        isRead: false,
      },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      data: messages.reverse(),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        hasMore: messages.length === parseInt(limit),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
    });
  }
};

/**
 * Get all conversations for a user
 */
const getUserConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get latest message for each conversation
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: mongoose.Types.ObjectId(userId) },
            { receiverId: mongoose.Types.ObjectId(userId) },
          ],
          deletedAt: null,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: "$conversationId",
          lastMessage: { $first: "$$ROOT" },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$receiverId", mongoose.Types.ObjectId(userId)] },
                    { $eq: ["$isRead", false] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "lastMessage.senderId",
          foreignField: "_id",
          as: "sender",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "lastMessage.receiverId",
          foreignField: "_id",
          as: "receiver",
        },
      },
      {
        $sort: { "lastMessage.createdAt": -1 },
      },
    ]);

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    console.error("❌ Error fetching conversations:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};

/**
 * Mark message as read
 */
const markMessageAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findOne({
      _id: messageId,
      receiverId: userId,
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    message.isRead = true;
    await message.save();

    // Notify sender via socket
    const io = req.app.get("io");
    if (io) {
      const onlineUsers = getOnlineUsers();
      const senderSocketId = onlineUsers.get(message.senderId.toString());

      if (senderSocketId) {
        io.to(senderSocketId).emit("messageRead", {
          messageId: message._id,
          conversationId: message.conversationId,
          readBy: userId,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Message marked as read",
    });
  } catch (error) {
    console.error("❌ Error marking message as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark message as read",
    });
  }
};

/**
 * Delete a message (soft delete)
 */
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findOne({
      _id: messageId,
      senderId: userId,
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found or not authorized",
      });
    }

    message.deletedAt = new Date();
    await message.save();

    res.status(200).json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error deleting message:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete message",
    });
  }
};

module.exports = {
  sendMessage,
  getConversation,
  getUserConversations,
  markMessageAsRead,
  deleteMessage,
};
