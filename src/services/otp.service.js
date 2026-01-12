const Otp = require('../models/otp.model');
const {
  sendOtpEmail,
  sendSuccessEmail, // still available if needed in controllers
  sendResendOTPEmail,
} = require('../utils/email.helper');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const User = require('../models/user.model'); // Assuming user model is needed for email and fullName
const MAX_ATTEMPTS = 5;

/**
 * Generates a 6-digit OTP code, hashes it, stores it in the database,
 * and sends it to the specified email address.
 *
 * @param {string} email
 * @param {string} fullName
 */

const sendOtp = async (email, fullName, sendVerificationEmail = true) => {
  try {
    // Clean up any existing OTPs for this email
    await Otp.deleteMany({ email });

    // Generate OTP
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    const hashedCode = await bcrypt.hash(code, 10);

    // Save OTP to database
    await Otp.create({ email, code: hashedCode, expiresAt });

    // Send email if required
    if (sendVerificationEmail) {
      try {
        await sendOtpEmail(email, fullName, code, 10);
        console.log('✅ OTP email sent to:', email);
      } catch (emailError) {
        // If email fails, delete the OTP we just created
        await Otp.deleteMany({ email });
        console.error('❌ Email send failed, OTP deleted:', emailError);
        throw new Error('Failed to send verification email. Please try again.');
      }
    }

    return { otp: code, expiration: expiresAt };
    
  } catch (error) {
    console.error('❌ sendOtp error:', error);
    throw error;
  }
};
/**
 * Verifies an OTP for a given email.
 *
 * @param {string} email
 * @param {string} code
 * @throws {Error} - If OTP is invalid, expired, or used
 */
const verifyOtp = async (email, code) => {
  const otpRecord = await Otp.findOne({ email }).sort({ createdAt: -1 });

  if (!otpRecord) {
    const error = new Error('No OTP found for this email.');
    error.statusCode = 404;
    throw error;
  }

  if (otpRecord.expiresAt < new Date()) {
    await Otp.deleteMany({ email });
    const error = new Error('OTP expired.');
    error.statusCode = 410;
    throw error;
  }

  if (otpRecord.isUsed) {
    const error = new Error('OTP already used.');
    error.statusCode = 409;
    throw error;
  }

  if (otpRecord.attempts >= MAX_ATTEMPTS) {
    await Otp.deleteMany({ email });
    const error = new Error('Too many incorrect attempts. OTP locked.');
    error.statusCode = 429;
    throw error;
  }

  const isMatch = await bcrypt.compare(code, otpRecord.code);
  if (!isMatch) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    const error = new Error('Incorrect OTP.');
    error.statusCode = 401;
    throw error;
  }

  otpRecord.isUsed = true;
  otpRecord.attempts = 0;
  await otpRecord.save();
};

/**
 * Generate and send a new OTP to the user (for resend).
 *
 * @param {string} email
 * @param {string} fullName
 */
const resendOtp = async (email, fullName = null) => {
    // 🔍 Get user to retrieve full name

  if (!fullName) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('User not found');
    }
    fullName = user.fullName;
  }


  await Otp.deleteMany({ email });

  const code = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const hashedCode = await bcrypt.hash(code, 10);

  await Otp.create({ email, code: hashedCode, expiresAt });

  await sendResendOTPEmail(email, fullName, code, 10);
  console.log("Sending Resend OTP to:",fullName); //debugging

};

module.exports = {
  sendOtp,
  verifyOtp,
  resendOtp,
};
