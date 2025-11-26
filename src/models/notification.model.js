const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        // System notifications
        'system',
        'account',
        'security',
        
        // Appointment notifications
        'appointment_created',
        'appointment_confirmed',
        'appointment_cancelled',
        'appointment_reminder',
        
        // Messaging notifications
        'new_message',
        'message_reply',
        
        // Contact/Inquiry notifications
        'contact_received',
        'contact_replied',
        
        // Property notifications
        'property_inquiry',
        'property_update',
        'new_property',
        'price_change',
        
        // Investment/Payment (your existing)
        'investment',
        'payment',
        'transaction',
        
        // General
        'general',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'delivered', 'read', 'failed'],
      default: 'pending',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    channels: {
      type: [String],
      enum: ['in_app', 'email', 'push', 'sms'],
      default: ['in_app'],
    },
    deliveryStatus: {
      in_app: { type: Boolean, default: false },
      email: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
    },
    metadata: {
      type: Object,
      default: {},
      // Can contain: appointmentId, messageId, propertyId, etc.
    },
    actionUrl: {
      type: String,
      default: null,
      // Frontend URL to navigate when notification is clicked
    },
    expiresAt: {
      type: Date,
      default: null,
      // For time-sensitive notifications
    },
    readAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  { 
    timestamps: true,
    indexes: [
      { userId: 1, createdAt: -1 },
      { userId: 1, isRead: 1 },
      { userId: 1, type: 1 },
      { status: 1, createdAt: 1 },
    ]
  }
);

// Mark as read
NotificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.status = 'read';
  this.readAt = new Date();
  return this.save();
};

// Mark as delivered
NotificationSchema.methods.markAsDelivered = function(channel) {
  this.status = 'delivered';
  this.deliveredAt = new Date();
  if (channel && this.deliveryStatus[channel] !== undefined) {
    this.deliveryStatus[channel] = true;
  }
  return this.save();
};

// Static method to get unread count
NotificationSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({ userId, isRead: false });
};

// Static method to mark all as read
NotificationSchema.statics.markAllAsRead = function(userId) {
  return this.updateMany(
    { userId, isRead: false },
    { isRead: true, status: 'read', readAt: new Date() }
  );
};

module.exports = mongoose.model('Notification', NotificationSchema);