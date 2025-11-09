// Import required libraries and models
const crypto = require('crypto');
const Session = require('../models/session.model');

/**
 * Creates a new session for a user.
 * @param {Object} options - Session creation options.
 * @param {string} options.userId - The user's ID.
 * @param {string} options.ipAddress - IP address initiating the session.
 * @param {string} options.userAgent - Device User-Agent string.
 * @param {Date} options.expiresAt - Expiry time for the session.
 * @returns {Object} The created session document.
 */
const createSession = async ({ userId, ipAddress, userAgent, expiresAt }) => {
  const sessionId = crypto.randomUUID();

  const session = await Session.create({
    userId,
    sessionId,
    ipAddress,
    userAgent,
    expiresAt
  });

  return session;
};

/**
 * Fetch an active session by its sessionId.
 * @param {string} sessionId - The session's unique ID.
 * @returns {Object|null} The session document or null if not found.
 */
const getSessionById = async (sessionId) => {
  return await Session.findOne({ sessionId, isActive: true });
};

/**
 * Deactivates (logs out) a specific session.
 * @param {string} sessionId - The session's unique ID.
 * @returns {void}
 */
const invalidateSession = async (sessionId) => {
  await Session.updateOne({ sessionId }, { isActive: false });
};

/**
 * Deactivates all sessions for a user (used for global logout / password reset).
 * @param {string} userId - The user's ID.
 * @returns {void}
 */
const invalidateAllUserSessions = async (userId) => {
  await Session.updateMany({ userId }, { isActive: false });
};

/**
 * Deletes expired sessions from the database.
 * Should be called periodically by a scheduled job.
 * @returns {void}
 */
const cleanExpiredSessions = async () => {
  await Session.deleteMany({ expiresAt: { $lt: new Date() } });
};

// Export all session management functions
module.exports = {
  createSession,
  getSessionById,
  invalidateSession,
  invalidateAllUserSessions,
  cleanExpiredSessions
};
