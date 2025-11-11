const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const { generateToken } = require("../config/jwt");
const { createSession } = require("./session.service");
const Session = require("../models/session.model");

/**
 * Registers a new user in the system.
 *
 * @param {Object} payload - The user registration data
 * @param {string} payload.email - The user's email address
 * @param {string} payload.password - The user's password (hashed by User model middleware)
 * @param {string} payload.name - The user's name
 *
 * @returns {Object} - The newly created user object (without token)
 *
 * @throws {Error} - If an existing user is found with the same email
 */
const registerUser = async ({
  email,
  password,
  fullName,
  role = "user",
  isVerified = false,
}) => {
  // Check if a user already exists with this email
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new Error("Email already registered");

  // Create a new user with the provided email, password, and name
  const user = await User.create({
    email,
    password,
    fullName,
    role,
    isVerified,
  });

  // Return only the user object, no token at this stage
  return { user };
};

/**
 * Authenticate a user by email and password,
 * create a session, and generate a JWT token.
 *
 * @param {Object} credentials - The login credentials.
 * @param {string} credentials.email - The user's email.
 * @param {string} credentials.password - The user's plain password.
 * @param {Object} context - Additional request context (ipAddress, userAgent).
 *
 * @returns {Object} - The authenticated user, session, and JWT token.
 *
 * @throws {Error} - If user is not found or password is invalid.
 */
const loginUser = async ({ email, password }, { ipAddress, userAgent }) => {
  // Find user by email
  const user = await User.findOne({ email });
  if (!user) throw new Error("Invalid credentials");

  // Check if the password matches the stored hashed password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new Error("Invalid credentials");

  // if (!user.isVerified) {
  //   const msg = user.role === 'admin'
  //     ? 'Your admin account has not been verified yet. Please contact an existing admin.'
  //     : 'Your account is not verified yet.';
  //   throw new Error(msg);
  // }
  if (user.role === "admin" && !user.isVerified) {
    throw new Error(
      "Your admin account has not been verified yet. Please contact an existing admin."
    );
  }

  // Create a session for this login
  const session = await createSession({
    userId: user.id,
    ipAddress,
    userAgent,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), // 7 days
  });

  // Generate a JWT token using your shared generateToken util
  const token = generateToken({
    id: user.id,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    sid: session.sessionId,
  });

  // Convert user doc to plain JS object and remove password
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
      expiresAt: session.expiresAt,
    },
  };
};

/**
 * Change or reset a user's password.
 *
 * @param {string} email - The user's email address
 * @param {string} newPassword - The new plain password to set (will be hashed by model middleware)
 *
 * @throws {Error} - If user is not found
 */
const changePassword = async (email, newPassword) => {
  // Find user by email
  const user = await User.findOne({ email });
  if (!user) throw new Error("User not found");

  // Update the password (hashed automatically by User model middleware)
  user.password = newPassword;

  // Save updated user document to the database
  await user.save();
};

/**
 * Logs out a user by terminating the active session.
 *
 * @param {string} sessionId - The session ID to invalidate
 * @returns {void}
 */
const logoutUser = async (sessionId) => {
  // Find and deactivate the session
  const session = await Session.findOne({ sessionId });

  if (!session) {
    throw new Error("Session not found");
  }

  // Mark session inactive
  session.isActive = false;
  await session.save();

  return true;
};

// User services

// Get a user by ID (e.g., for profile)
const getUserById = async (userId) => {
  return await User.findById(userId).select("+password");
};

// Update profile (e.g., fullName, phone)
const updateUserProfile = async (userId, updates) => {
  return await User.findByIdAndUpdate(userId, updates, { new: true }).select(
    "-password"
  );
};


const addBankToUser = async (userId, bank) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  // Prevent adding duplicate account numbers
  const isDuplicate = user.banks.some(
    (b) => b.accountNumber === bank.accountNumber
  );

  if (isDuplicate) {
    throw new Error("This bank account has already been added.");
  }

  user.banks.push(bank);
  await user.save();
  return user;
};

// Get all banks for a user
const getUserBanks = async (userId) => {
  const user = await User.findById(userId).select("banks");
  return user?.banks || [];
};

// Remove a bank by bankId
const removeUserBank = async (userId, bankId) => {
  return await User.findByIdAndUpdate(
    userId,
    { $pull: { banks: { _id: bankId } } },
    { new: true }
  ).select("banks");
};

// Change password
const updatePassword = async (userId, hashedPassword) => {
  return await User.findByIdAndUpdate(
    userId,
    { password: hashedPassword },
    { new: true }
  );
};

// Delete user
const deleteUserAccount = async (userId) => {
  return await User.findByIdAndDelete(userId);
};

// Set notification preference
const setNotificationPreference = async (userId, preference) => {
  return await User.findByIdAndUpdate(
    userId,
    { notificationPreference: preference },
    { new: true }
  ).select("notificationPreference");
};

const verifyUserToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ status: 401, message: "No token, authorization denied." });
    }

    const token = authHeader.split(" ")[1];

    // Call Auth Service to validate the token
    const response = await axios.post(
      `${process.env.AUTH_SERVICE_URL}/verify-token`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );

    // Attach user payload to request
    req.user = response.data.user;
    req.userToken = token;

    next();
  } catch (err) {
    console.error("User token validation failed:", err.message);

    if (err.response && err.response.status) {
      return res.status(err.response.status).json(err.response.data);
    }

    return res.status(401).json({ status: 401, message: "Unauthorized access." });
  }
};

module.exports = {
  registerUser,
  loginUser,
  changePassword,
  logoutUser,
  getUserById,
  updateUserProfile,
  addBankToUser,
  getUserBanks,
  removeUserBank,
  updatePassword,
  deleteUserAccount,
  setNotificationPreference,
  verifyUserToken,
};
