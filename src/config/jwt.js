// Import the jsonwebtoken library for handling JWT tokens
const jwt = require('jsonwebtoken');

/**
 * Generates a new JWT token based on the provided payload.
 * The payload typically includes:
 * - User ID
 * - User Role
 * - Session ID (sid)
 *
 * @param {Object} payload - The data to embed inside the token (e.g. id, role, sid).
 * @returns {string} - The signed JWT token.
 */
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    // Token expiration time, pulled from environment variable or defaults to 1 day
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
};

/**
 * Verifies and decodes a JWT token.
 * 
 * @param {string} token - The JWT token to verify.
 * @returns {Object|null} - Returns the decoded token payload if valid, or null if invalid/expired.
 */
const verifyToken = (token) => {
  try {
    // Verify token signature and expiration using the secret key
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    // Return null if token is invalid, expired, or malformed
    return null;
  }
};

// Export the token utilities for use in other parts of the application
module.exports = {
  generateToken,
  verifyToken,
};
