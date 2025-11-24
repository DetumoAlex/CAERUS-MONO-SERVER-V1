const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const onlineUsers = new Map();

function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error: No token provided"));
    }

    try {
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    console.log(`✅ User connected via socket: ${userId}`);

    // Add user to online users map
    onlineUsers.set(userId, socket.id);

    // Broadcast user online status
    socket.broadcast.emit("userOnline", { userId });

    // ========== MESSAGING EVENTS ==========

    // Join conversation room
    socket.on("joinConversation", (conversationId) => {
      socket.join(conversationId);
      console.log(`👥 User ${userId} joined conversation: ${conversationId}`);
    });

    // Leave conversation room
    socket.on("leaveConversation", (conversationId) => {
      socket.leave(conversationId);
      console.log(`👋 User ${userId} left conversation: ${conversationId}`);
    });

    // Typing indicator
    socket.on("typing", (data) => {
      const { conversationId, isTyping } = data;
      socket.to(conversationId).emit("userTyping", {
        userId,
        conversationId,
        isTyping,
      });
    });

    // Message delivery acknowledgment
    socket.on("messageDelivered", (messageId) => {
      socket.broadcast.emit("messageDeliveryStatus", {
        messageId,
        status: "delivered",
      });
    });

    // Message read acknowledgment
    socket.on("messageRead", (data) => {
      const { messageId, conversationId } = data;
      socket.to(conversationId).emit("messageReadStatus", {
        messageId,
        conversationId,
        readBy: userId,
      });
    });

    // ========== DISCONNECT ==========

    socket.on("disconnect", () => {
      onlineUsers.delete(userId);
      console.log(`🔌 User disconnected: ${userId}`);

      // Broadcast user offline status
      socket.broadcast.emit("userOffline", { userId });
    });

    // Handle errors
    socket.on("error", (error) => {
      console.error(`❌ Socket error for user ${userId}:`, error);
    });
  });

  // Handle server-level errors
  io.engine.on("connection_error", (err) => {
    console.error("❌ Socket.io connection error:", err);
  });

  return io;
}

function getOnlineUsers() {
  return onlineUsers;
}

function sendRealTimeNotification(io, userId, data) {
  const socketId = onlineUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit("newNotification", data);
    console.log(`📢 Notification sent to ${userId}`);
    return true;
  }
  return false;
}

function sendRealTimeMessage(io, receiverId, messageData) {
  const socketId = onlineUsers.get(receiverId);
  if (socketId) {
    io.to(socketId).emit("newMessage", messageData);
    console.log(`💬 Message sent to ${receiverId}`);
    return true;
  }
  return false;
}

function broadcastToConversation(io, conversationId, event, data) {
  io.to(conversationId).emit(event, data);
}

function getUserOnlineStatus(userId) {
  return onlineUsers.has(userId);
}

function getOnlineUserCount() {
  return onlineUsers.size;
}

module.exports = {
  initSocket,
  getOnlineUsers,
  sendRealTimeNotification,
  sendRealTimeMessage,
  broadcastToConversation,
  getUserOnlineStatus,
  getOnlineUserCount,
};
