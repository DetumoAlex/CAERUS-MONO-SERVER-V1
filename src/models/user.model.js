// Import mongoose library for defining MongoDB schemas and models
const mongoose = require("mongoose");

// Import bcrypt for securely hashing passwords
const bcrypt = require("bcrypt");
const { required } = require("joi");

/**
 * Define the schema for the User collection in MongoDB.
 * This schema outlines the structure and rules for user documents.
 */
const userSchema = new mongoose.Schema({
  // Google OAuth ID (if applicable). Unique but sparse (can be null for email/password users)
  googleId: { type: String, unique: true, sparse: true },

  profilePicture: {
    type: String,
  },
  authProvider: {
    type: String,
    enum: ["local", "google"],
    default: "local",
  },

  // User's email address. Required and must be unique
  email: { type: String, unique: true, required: true },

  // User's display name (optional)
  fullName: { type: String },

  // The user's phone number (optional)
  phone: { type: String },

  // User's hashed password (optional if using OAuth)
  password: { type: String, required: function () {
    return this.authProvider === "local";
  } },

  // User's role within the system (user or admin)
  role: { type: String, enum: ["user", "admin"], default: "user" },

  // Flag to indicate whether the user has been disabled (e.g., by an admin)
  isDisabled: { type: Boolean, default: false },

  // Indicates whether the user has verified their email or not
  isVerified: { type: Boolean, default: false },

  // An array of bank accounts linked to the user
  banks: [
    {
      bankName: String, // Name of the bank (e.g., 'Access Bank')
      accountNumber: String, // User's account number
      bankCode: String, // Bank code (for payment processors or validations)
    },
  ],

  // Preferred method for receiving notifications (email or push)
  notificationPreference: {
    type: String,
    enum: ["email", "push"],
    default: "email",
  },

  // Timestamp for when the user was created in the system
  createdAt: { type: Date, default: Date.now },
});

/**
 * Mongoose pre-save middleware.
 * Automatically hashes the user's password before saving to the database,
 * but only if the password field was modified or newly set.
 */
userSchema.pre("save", async function (next) {
  try {
    // Only hash the password if it has been modified or is new
    if (!this.isModified("password")) return next();

    // Hash the password with 10 salt rounds
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Instance method to compare a given plain-text password
 * with the user's hashed password stored in the database.
 *
 * @param {string} candidatePassword - The plain password to compare
 * @returns {Promise<boolean>} - True if passwords match, false otherwise
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Export the User model, allowing it to be imported and used for
 * database operations like find, create, update, and delete.
 */
module.exports = mongoose.model("User", userSchema);
