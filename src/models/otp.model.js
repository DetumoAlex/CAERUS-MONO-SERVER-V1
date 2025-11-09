const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Define the schema for storing OTP codes securely
const otpSchema = new mongoose.Schema(
  {
    // The email address associated with this OTP. Required field.
    email: { type: String, required: true },

    // The hashed OTP code. Will be hashed before saving.
    code: { type: String, required: true },

    // The exact date and time when this OTP will expire. Required field.
    expiresAt: { type: Date, required: true },

    // Tracks whether the OTP has been used for verification.
    isUsed: { type: Boolean, default: false },

    // Tracks number of failed attempts made on this OTP
    attempts: { type: Number, default: 0 }
  },
  {
    timestamps: true, // adds 'createdAt' and 'updatedAt'
  }
);

// Pre-save hook to hash OTP code before saving to DB
// otpSchema.pre('save', async function (next) {
//   // Only hash if the code field is modified or it's a new document
//   if (!this.isModified('code')) return next();

//   try {
//     const saltRounds = 10;
//     const hashedCode = await bcrypt.hash(this.code, saltRounds);
//     this.code = hashedCode;
//     next();
//   } catch (err) {
//     next(err);
//   }
// });

module.exports = mongoose.model('Otp', otpSchema);
