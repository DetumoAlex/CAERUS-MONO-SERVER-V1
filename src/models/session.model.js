// Import the mongoose library for schema definition and database operations
const mongoose = require('mongoose');

/**
 * Define the schema for managing user sessions.
 * This schema tracks individual login sessions per user and device,
 * allowing for session control, auditing, and device management.
 */
const sessionSchema = new mongoose.Schema({

  // The user ID this session belongs to (referencing the User model)
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },

  // A unique identifier for this session (e.g., UUID or nanoid)
  sessionId: { 
    type: String, 
    required: true, 
    unique: true 
  },

  // The IP address from which this session was initiated (optional)
  ipAddress: { 
    type: String 
  },

  // The device's User-Agent string (browser, OS, etc.) that initiated the session (optional)
  userAgent: { 
    type: String 
  },

  // Indicates whether the session is currently active or has been invalidated (e.g., user logged out)
  isActive: { 
    type: Boolean, 
    default: true 
  },

  // The expiration date and time for this session.
  // Once this time passes, the session is considered invalid.
  expiresAt: { 
    type: Date, 
    required: true 
  }

}, {
  // Automatically adds 'createdAt' and 'updatedAt' timestamps for each document
  timestamps: true
});

// Create TTL index on 'expiresAt' — MongoDB will auto-remove expired sessions
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Export the Session model so it can be used throughout the auth service
module.exports = mongoose.model('Session', sessionSchema);
