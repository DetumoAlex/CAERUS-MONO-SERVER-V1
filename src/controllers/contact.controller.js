const Contact = require("../models/contact.model");
const {
  notifyCaerus,
  acknowledgeUser,
  sendReplyEmail,
} = require("../utils/email.helper");
const { sendContactNotification } = require("./notification.controller");

/**
 * Submit contact form (PUBLIC)
 */
const submitContactForm = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, subject, message } = req.body;

    // Create contact submission
    const contact = await Contact.create({
      firstName,
      lastName,
      email,
      phone,
      subject,
      message,
    });

    // Send email notifications
    try {
      await notifyCaerus({
        name: `${firstName} ${lastName}`,
        email,
        phone,
        subject,
        message,
      });

      await acknowledgeUser({
        name: firstName,
        email,
      });
    } catch (emailError) {
      console.error("⚠️ Email notification failed:", emailError);
      // Don't fail the request if email fails
    }

    // ========================================
    // 🔔 NOTIFICATION: Notify admin(s)
    // ========================================
    try {
      const adminId = process.env.ADMIN_USER_ID; // Set this in your .env

      if (adminId) {
        await sendContactNotification({
          contactId: contact._id,
          adminId: adminId,
          metadata: {
            name: `${firstName} ${lastName}`,
            subject: subject,
            email: email,
            phone: phone,
            messagePreview:
              message.substring(0, 100) + (message.length > 100 ? "..." : ""),
          },
        });
        console.log("✅ Admin notification sent for new contact inquiry");
      } else {
        console.warn("⚠️ ADMIN_USER_ID not set in environment variables");
      }

      // Optional: Notify multiple admins
      const adminIds = process.env.ADMIN_USER_IDS?.split(",") || [];
      if (adminIds.length > 0) {
        for (const id of adminIds) {
          await sendContactNotification({
            contactId: contact._id,
            adminId: id.trim(),
            metadata: {
              name: `${firstName} ${lastName}`,
              subject: subject,
              email: email,
              phone: phone,
              messagePreview:
                message.substring(0, 100) + (message.length > 100 ? "..." : ""),
            },
          });
        }
        console.log(`✅ Notifications sent to ${adminIds.length} admins`);
      }
    } catch (notificationError) {
      console.error("⚠️ Failed to send admin notification:", notificationError);
      // Don't fail the request if notification fails
    }

    res.status(201).json({
      success: true,
      message: "Your message has been received. We will get back to you soon!",
      data: {
        id: contact._id,
        status: contact.status,
      },
    });
  } catch (error) {
    console.error("❌ Error submitting contact form:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit contact form",
    });
  }
};

/**
 * Reply to contact (ADMIN)
 */
const replyToContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { replyMessage } = req.body;
    const adminId = req.user.id;

    const contact = await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    contact.replyMessage = replyMessage;
    contact.repliedAt = new Date();
    contact.repliedBy = adminId;
    contact.status = "in_progress";
    await contact.save();

    // Send reply email to user
    await sendReplyEmail({
      name: `${contact.firstName} ${contact.lastName}`,
      email: contact.email,
      replyMessage,
    });

    // ========================================
    // 🔔 NOTIFICATION: Notify user about reply (optional)
    // ========================================
    try {
      if (contact.userId) {
        const { createNotification } = require("./notification.controller");
        await createNotification({
          userId: contact.userId,
          type: "contact_replied",
          title: "💬 Response to Your Inquiry",
          message: `We've replied to your inquiry about "${contact.subject}"`,
          priority: "high",
          channels: ["in_app", "email"],
          metadata: {
            contactId: contact._id,
            subject: contact.subject,
          },
          actionUrl: `/contact/replies/${contact._id}`,
        });
      }
    } catch (notificationError) {
      console.error("⚠️ Failed to send reply notification:", notificationError);
    }

    res.status(200).json({
      success: true,
      message: "Reply sent successfully",
      data: contact,
    });
  } catch (error) {
    console.error("❌ Error replying to contact:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send reply",
    });
  }
};

/**
 * Get all contacts (ADMIN)
 */
const getAllContacts = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, isRead } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (isRead !== undefined) filter.isRead = isRead === "true";

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const contacts = await Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Contact.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: contacts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching contacts:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch contacts",
    });
  }
};

/**
 * Get contact by ID (ADMIN)
 */
const getContactById = async (req, res) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    // Mark as read when admin views it
    if (!contact.isRead) {
      contact.isRead = true;
      await contact.save();
    }

    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    console.error("❌ Error fetching contact:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch contact",
    });
  }
};

/**
 * Update contact status (ADMIN)
 */
const updateContactStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, isResolved, isRead, adminNotes } = req.body;

    const updates = {};
    if (status) updates.status = status;
    if (isResolved !== undefined) updates.isResolved = isResolved;
    if (adminNotes !== undefined) updates.adminNotes = adminNotes;
    if (isRead !== undefined) updates.isRead = true; // Mark as read when updated

    const contact = await Contact.findByIdAndUpdate(id, updates, { new: true });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Contact updated successfully",
      data: contact,
    });
  } catch (error) {
    console.error("❌ Error updating contact:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update contact",
    });
  }
};

/**
 * Delete contact (ADMIN)
 */
const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findByIdAndDelete(id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Contact deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error deleting contact:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete contact",
    });
  }
};

/**
 * Get contact statistics (ADMIN)
 */
const getContactStats = async (req, res) => {
  try {
    const stats = await Contact.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const total = await Contact.countDocuments();
    const unread = await Contact.countDocuments({ isRead: false });
    const resolved = await Contact.countDocuments({ isResolved: true });

    res.status(200).json({
      success: true,
      data: {
        total,
        unread,
        resolved,
        byStatus: stats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    console.error("❌ Error fetching contact stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch statistics",
    });
  }
};

module.exports = {
  submitContactForm,
  getAllContacts,
  getContactById,
  updateContactStatus,
  replyToContact,
  deleteContact,
  getContactStats,
};
