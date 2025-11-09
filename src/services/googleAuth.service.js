// const User = require('../models/user.model');
// const { generateToken } = require('../config/jwt');
// const { createSession } = require('./session.service');

// /**
//  * Handle Google OAuth sign-in and account linking.
//  * 
//  * @param {Object} profile - Google profile object received from OAuth
//  * @param {Object} meta - Additional metadata like IP and User-Agent
//  * @param {string} meta.ipAddress
//  * @param {string} meta.userAgent
//  * 
//  * @returns {Object} - The authenticated user, generated JWT token, and session metadata
//  */
// const handleGoogleAuth = async (profile, { ipAddress, userAgent }) => {
//   // Try to find existing user with matching Google ID
//   let user = await User.findOne({ googleId: profile.id });

//   // If user doesn't exist, create a new user from Google profile data
//   if (!user) {
//     user = await User.create({
//       googleId: profile.id,
//       email: profile.emails[0].value,
//       name: profile.displayName,
//     });
//   }

//   // Create a session for this Google login
//   const session = await createSession({
//     userId: user._id,
//     ipAddress,
//     userAgent,
//     expiresAt: new Date(Date.now() + (1000 * 60 * 60 * 24 * 7)) // 7 days
//   });

//   // Generate a JWT token including session ID in payload
//   const token = generateToken({
//     id: user._id,
//     role: user.role,
//     sid: session.sessionId
//   });

//   // Convert user document to plain JS object and remove password (if it exists)
//   const userObj = user.toObject();
//   delete userObj.password;

//   // Return user, token, and session metadata
//   return {
//     user: userObj,
//     token,
//     session: {
//       id: session.sessionId,
//       ipAddress: session.ipAddress,
//       userAgent: session.userAgent,
//       expiresAt: session.expiresAt
//     }
//   };
// };

// module.exports = { handleGoogleAuth };


const User = require('../models/user.model');
const { generateToken } = require('../config/jwt');
const { createSession } = require('./session.service');

/**
 * Handle Google OAuth sign-in and account linking.
 * 
 * @param {Object} profile - Google profile object received from OAuth
 * @param {Object} [meta={}] - Optional metadata like IP and User-Agent
 * @param {string} [meta.ipAddress]
 * @param {string} [meta.userAgent]
 * 
 * @returns {Object} - The authenticated user, generated JWT token, and session metadata
 */
const handleGoogleAuth = async (profile, meta = {}) => {
  const { ipAddress, userAgent } = meta;

  // Try to find existing user with matching Google ID
  let user = await User.findOne({ googleId: profile.id });

  // If user doesn't exist, create a new user from Google profile data
  if (!user) {
    user = await User.create({
      googleId: profile.id,
      email: profile.emails[0].value,
      name: profile.displayName,
    });
  }

  // Create a session for this Google login
  const session = await createSession({
    userId: user._id,
    ipAddress,
    userAgent,
    expiresAt: new Date(Date.now() + (1000 * 60 * 60 * 24 * 7)) // 7 days
  });

  // Generate a JWT token including session ID in payload
  const token = generateToken({
    id: user._id,
    role: user.role,
    sid: session.sessionId
  });

  // Convert user document to plain JS object and remove password (if it exists)
  const userObj = user.toObject();
  delete userObj.password;

  // Return user, token, and session metadata
  return {
    user: userObj,
    token,
    session: {
      id: session.sessionId,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      expiresAt: session.expiresAt
    }
  };
};

module.exports = { handleGoogleAuth };
