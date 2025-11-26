const Notification = require("../models/notification.model");
const User = require("../models/user.model");
const { sendRealTimeNotification } = require("../utils/socket");
const { sendNotificationEmail } = require("../utils/email.helper");

/**
 * Create and send notification (internal use)
 */
async function createNotification({
  userId,
  type,
  title,
  message,
  priority = "medium",
  channels = ["in_app"],
  metadata = {},
  actionUrl = null,
  expiresAt = null,
}) {
  try {
    console.log(`🔔 Creating notification for user ${userId}: ${type}`);

    // Create notification in database
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      priority,
      channels,
      metadata,
      actionUrl,
      expiresAt,
      status: "pending",
    });

    // Get user details
    const user = await User.findById(userId);
    if (!user) {
      console.warn(`⚠️ User ${userId} not found for notification`);
      return { success: false, notification };
    }

    // Check user preferences
    const userPrefs = user.notificationPreferences || {
      in_app: true,
      email: true,
      push: false,
    };

    // Send via requested channels
    const deliveryPromises = [];

    // 1. In-app notification (real-time via Socket.io)
    if (channels.includes("in_app") && userPrefs.in_app !== false) {
      const io = global.io; // Access socket.io instance
      if (io) {
        const sent = sendRealTimeNotification(io, userId.toString(), {
          notificationId: notification._id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          priority: notification.priority,
          actionUrl: notification.actionUrl,
          metadata: notification.metadata,
          createdAt: notification.createdAt,
        });

        if (sent) {
          notification.deliveryStatus.in_app = true;
          console.log(`✅ Real-time notification sent to ${userId}`);
        }
      }
    }

    // 2. Email notification
    if (channels.includes("email") && userPrefs.email !== false && user.email) {
      deliveryPromises.push(
        sendNotificationEmail({
          to: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          type,
          title,
          message,
          actionUrl,
          metadata,
        })
          .then(() => {
            notification.deliveryStatus.email = true;
            console.log(`✅ Email notification sent to ${user.email}`);
          })
          .catch((err) => {
            console.error(`❌ Email notification failed:`, err.message);
          })
      );
    }

    // 3. Push notification (future implementation)
    if (channels.includes("push") && userPrefs.push) {
      // TODO: Implement web push notifications
      console.log("📱 Push notifications not yet implemented");
    }

    // Wait for all delivery attempts
    await Promise.allSettled(deliveryPromises);

    // Update status
    notification.status = "delivered";
    notification.deliveredAt = new Date();
    await notification.save();

    return { success: true, notification };
  } catch (error) {
    console.error("❌ Error creating notification:", error);
    throw error;
  }
}

/**
 * Send appointment notification
 */
async function sendAppointmentNotification({
  appointmentId,
  type,
  userId,
  metadata = {},
}) {
  const titles = {
    appointment_created: "📅 Appointment Booked",
    appointment_confirmed: "✅ Appointment Confirmed",
    appointment_cancelled: "❌ Appointment Cancelled",
    appointment_reminder: "⏰ Appointment Reminder",
  };

  const messages = {
    appointment_created: `Your appointment has been scheduled for ${metadata.date} at ${metadata.time}.`,
    appointment_confirmed: `Your appointment on ${metadata.date} at ${metadata.time} has been confirmed.`,
    appointment_cancelled: `Your appointment on ${metadata.date} at ${metadata.time} has been cancelled.`,
    appointment_reminder: `Reminder: You have an appointment tomorrow at ${metadata.time}.`,
  };

  return createNotification({
    userId,
    type,
    title: titles[type],
    message: messages[type],
    priority: type === "appointment_reminder" ? "high" : "medium",
    channels: ["in_app", "email"],
    metadata: { appointmentId, ...metadata },
    actionUrl: `/appointments/${appointmentId}`,
  });
}

/**
 * Send message notification
 */
async function sendMessageNotification({
  messageId,
  senderId,
  receiverId,
  content,
  senderName,
}) {
  return createNotification({
    userId: receiverId,
    type: "new_message",
    title: "💬 New Message",
    message: `${senderName}: ${content.substring(0, 100)}${
      content.length > 100 ? "..." : ""
    }`,
    priority: "medium",
    channels: ["in_app", "email"],
    metadata: { messageId, senderId, senderName },
    actionUrl: `/messages/${senderId}`,
  });
}

/**
 * Send contact inquiry notification (to admin)
 */
async function sendContactNotification({ contactId, adminId, metadata = {} }) {
  return createNotification({
    userId: adminId,
    type: "contact_received",
    title: "📧 New Contact Inquiry",
    message: `New inquiry from ${metadata.name}: ${metadata.subject}`,
    priority: "high",
    channels: ["in_app", "email"],
    metadata: { contactId, ...metadata },
    actionUrl: `/admin/contacts/${contactId}`,
  });
}

/**
 * Send property notification
 */
async function sendPropertyNotification({
  userId,
  type,
  propertyId,
  metadata = {},
}) {
  const titles = {
    property_inquiry: "🏠 Property Inquiry Received",
    property_update: "🔔 Property Updated",
    new_property: "✨ New Property Listed",
    price_change: "💰 Price Update",
  };

  const messages = {
    property_inquiry: `New inquiry for ${metadata.propertyName}`,
    property_update: `${metadata.propertyName} has been updated`,
    new_property: `New property: ${metadata.propertyName} is now available`,
    price_change: `Price updated for ${metadata.propertyName}: ${metadata.newPrice}`,
  };

  return createNotification({
    userId,
    type,
    title: titles[type],
    message: messages[type],
    priority: "medium",
    channels: ["in_app", "email"],
    metadata: { propertyId, ...metadata },
    actionUrl: `/properties/${propertyId}`,
  });
}

/**
 * Get all notifications for a user
 */
async function getUserNotifications(req, res) {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, type, isRead } = req.query;

    const filter = { userId };
    if (type) filter.type = type;
    if (isRead !== undefined) filter.isRead = isRead === "true";

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
      unreadCount,
    });
  } catch (error) {
    console.error("❌ Error fetching notifications:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
}

/**
 * Get unread count
 */
async function getUnreadCount(req, res) {
  try {
    const userId = req.user.id;
    const count = await Notification.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      unreadCount: count,
    });
  } catch (error) {
    console.error("❌ Error getting unread count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get unread count",
    });
  }
}

/**
 * Mark notification as read
 */
async function markNotificationAsRead(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({
      _id: id,
      userId,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    await notification.markAsRead();

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    console.error("❌ Error marking notification as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
    });
  }
}

/**
 * Mark all notifications as read
 */
async function markAllAsRead(req, res) {
  try {
    const userId = req.user.id;

    await Notification.markAllAsRead(userId);

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error("❌ Error marking all as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark all as read",
    });
  }
}

/**
 * Delete notification
 */
async function deleteNotification(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOneAndDelete({
      _id: id,
      userId,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted",
    });
  } catch (error) {
    console.error("❌ Error deleting notification:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete notification",
    });
  }
}

/**
 * Update notification preferences
 */
async function updateNotificationPreferences(req, res) {
  try {
    const userId = req.user.id;
    const { in_app, email, push, sms } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        notificationPreferences: {
          in_app: in_app !== undefined ? in_app : true,
          email: email !== undefined ? email : true,
          push: push !== undefined ? push : false,
          sms: sms !== undefined ? sms : false,
        },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Notification preferences updated",
      data: user.notificationPreferences,
    });
  } catch (error) {
    console.error("❌ Error updating preferences:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update preferences",
    });
  }
}

/**
 * Get notification preferences
 */
async function getNotificationPreferences(req, res) {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select("notificationPreferences");

    res.status(200).json({
      success: true,
      data: user.notificationPreferences || {
        in_app: true,
        email: true,
        push: false,
        sms: false,
      },
    });
  } catch (error) {
    console.error("❌ Error fetching preferences:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch preferences",
    });
  }
}

module.exports = {
  // Internal functions (used by other services)
  createNotification,
  sendAppointmentNotification,
  sendMessageNotification,
  sendContactNotification,
  sendPropertyNotification,

  // API endpoints
  getUserNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllAsRead,
  deleteNotification,
  updateNotificationPreferences,
  getNotificationPreferences,
};
