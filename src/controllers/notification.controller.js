const mongoose = require("mongoose");
// const { io } = require("../../index"); 
// const { sendEmail } = require("../../utils/sendEmail");
const Notification = require("../models/notification.model");
const User = require("../models/user.model");


/**
 * ✅ Generic notification entry point (used by Kafka consumer).
 * Supports multi-channel if needed, but for payments it calls sendPaymentConfirmation().
 */
async function sendNotification({ userId, type, message, metadata = {}, channels = ["email"] }) {
  try {
    console.log(`🔔 sendNotification type=${type} userId=${userId}`);

    // Resolve user info:
    let user = {
      email: metadata.email || metadata.finalUserEmail || null,
      firstName: metadata.firstName || metadata.finalUserFirstName || null,
      lastName: metadata.lastName || metadata.finalUserLastName || null,
    };

  

    if (!user.email) {
      console.warn("⚠️ sendNotification: no email resolved, skipping email channel.");
    }

    // Dispatch per type
    if (type === "transaction") {
      const investment = {
        investmentPropertyId: metadata.propertyName || metadata.investmentId || "Investment Property",
        amountInvested: metadata.amount || metadata.amountInvested || metadata.amountInvestedInNaira || 0,
        category: metadata.category || "N/A",
        reference: metadata.reference || metadata.paymentRef || metadata.ref || "",
        transactionId: metadata.transactionId || metadata._id || "",
        unitsBought: metadata.units || metadata.unitsBought || 0,
        paymentDate: metadata.paidAt || new Date(),
      };

      if (user.email) {
        try {
          await sendPaymentConfirmation(user, investment);
          console.log(`✅ Payment confirmation email sent to ${user.email}`);
        } catch (err) {
          console.error("❌ sendPaymentConfirmation failed:", err.message);
        }
      }
      return { success: true };
    }

    if (type === "investment") {
      if (user.email) {
        try {
          await sendPaymentConfirmation(user, {
            investmentPropertyId: metadata.investmentPropertyId || "Investment Property",
            amountInvested: metadata.amountInvested || metadata.amount || 0,
            category: metadata.category || "N/A",
            reference: metadata.reference || "",
            paymentDate: metadata.maturityDate || new Date(),
            unitsBought: metadata.units || 0,
          });
          console.log(`✅ Investment email sent to ${user.email}`);
        } catch (err) {
          console.error("❌ Investment email failed:", err.message);
        }
      }
      return { success: true };
    }

    console.log(`ℹ️ Unhandled notification type: ${type}`);
    return { success: false, message: "Unhandled notification type" };
  } catch (err) {
    console.error("❌ sendNotification error:", err.message);
    throw err;
  }
}

// ✅ Update Notification Preferences
async function updateNotificationPreferences(req, res) {
  try {
    const { push, email } = req.body.notificationPreferences;
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { notificationPreferences: { push, email } },
      { new: true }
    );

    res.status(200).json({
      message: "Notification preferences updated successfully",
      notificationPreferences: updatedUser.notificationPreferences,
    });
  } catch (error) {
    console.error("❌ Error updating notification preferences:", error);
    res.status(500).json({ message: "An unexpected error occurred" });
  }
}

// ✅ Get All Notifications for a User
async function getUserNotifications(req, res) {
  try {
    const userId = req.user.id;
    const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json({ notifications });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ✅ Mark Notification as Read
async function markNotificationAsRead(req, res) {
  try {
    const { id } = req.params;
    const notification = await Notification.findById(id);
    if (!notification) return res.status(404).json({ message: "Notification not found" });

    notification.isRead = true;
    await notification.save();

    res.status(200).json({ message: "Notification marked as read" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// ✅ Export everything cleanly
module.exports = {
  sendNotification,
  updateNotificationPreferences,
  getUserNotifications,
  markNotificationAsRead,
};