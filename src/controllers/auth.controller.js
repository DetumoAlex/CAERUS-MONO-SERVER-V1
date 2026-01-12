const {
  registerUser,
  loginUser,
  changePassword,
  logoutUser,
} = require("../services/auth.service");
const userService = require("../services/auth.service");
const { sendOtp, verifyOtp, resendOtp } = require("../services/otp.service");
const { handleGoogleAuth } = require("../services/googleAuth.service");
const User = require("../models/user.model");
const {
  sendSuccessEmail,
  resetSuccessful,
  sendOtpEmail,
  passwordResetEmail,
} = require("../utils/email.helper");

// ✅ Register User
const register = async (req, res, next) => {
  try {
    const { email, password, fullName, role } = req.body;

    // ✅ Input validation
    if (!email || !password || !fullName) {
      return res
        .status(400)
        .json({ message: "Full name, email, and password are required." });
    }

    if (
      password.length < 6 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[!@#$%^&*]/.test(password)
    ) {
      return res.status(400).json({
        message:
          "Password must be at least 6 characters long and include uppercase, lowercase, number, and special character.",
      });
    }

    if (fullName.length < 2) {
      return res
        .status(400)
        .json({ message: "Name must be at least 2 characters long." });
    }

    // ✅ Check if email already exists BEFORE creating user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ status: 409, message: "Email already in use." });
    }

    // ✅ STEP 1: Try to send OTP FIRST (before creating user)
    let otpDetails;
    try {
      otpDetails = await sendOtp(email, fullName, true);
      console.log('✅ OTP sent successfully to:', email);
    } catch (otpError) {
      console.error('❌ Failed to send OTP:', otpError.message);
      return res.status(500).json({
        status: 500,
        message: "Failed to send verification email. Please try again later.",
      });
    }

    // ✅ STEP 2: Only create user if OTP was sent successfully
    let user;
    try {
      const result = await registerUser({
        email,
        password,
        fullName,
        isVerified: false,
        role,
      });
      user = result.user;
      console.log('✅ User created successfully:', user.email);
    } catch (userError) {
      // If user creation fails after OTP was sent, clean up the OTP
      await Otp.deleteMany({ email });
      console.error('❌ User creation failed:', userError.message);
      
      if (userError.message === "Email already registered") {
        return res
          .status(409)
          .json({ status: 409, message: "Email already in use." });
      }
      
      throw userError; // Re-throw to be caught by outer catch
    }

    // ✅ Both OTP sent AND user created successfully
    return res.status(201).json({
      status: 201,
      message: "Registration successful. OTP sent to your email.",
    });

  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ status: 400, message: error.message });
    }

    console.error('❌ Registration error:', error);
    return res
      .status(500)
      .json({ status: 500, message: "An unexpected error occurred." });
  }
};


// ✅ verifyUserOtp
const verifyUserOtp = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res
        .status(400)
        .json({ status: 400, message: "OTP code required." });
    }

    // Step 1: Verify the OTP only
    await verifyOtp(email, code);

    // Step 2: Mark user as verified
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ status: 404, message: "User not found." });
    }

    if (!user.isVerified) {
      user.isVerified = true;
      await user.save();

      // Step 3: Send success email
      await sendSuccessEmail(user.email, user.fullName);
    }

    return res
      .status(200)
      .json({ status: 200, message: "OTP verified. Account is now active." });
  } catch (error) {
    console.error("OTP verification error:", error.message);
    return res.status(400).json({ status: 400, message: error.message });
  }
};

// ✅ Resend OTP
const resendOtpController = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    // const user = await User.findOne({ email });
    // if (!user) {
    //   return res.status(404).json({ message: 'User not found.' });
    // }

    await resendOtp(email);

    res.status(200).json({ message: "OTP resent successfully." });
  } catch (error) {
    next(error);
  }
};

// ✅ Forgot Password (Send OTP)
const forgotPassword = async (req, res, next) => {
  console.log("forgotPassword called");
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // await sendOtp(email, user.fullName);
    const result = await sendOtp(user.email, user.fullName, false);
    console.log("OTP details:", result.otp, result.expiration);

    await passwordResetEmail(
      user.email,
      user.fullName,
      result.otp,
      result.expiration
    ); // ✅ no longer undefined

    res.status(200).json({ message: "Password reset OTP sent to your email." });
  } catch (error) {
    next(error);
  }
};

// ✅ Reset Password
const resetPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    await changePassword(email, newPassword);

    // ✅ Send success email
    await resetSuccessful(email, user.fullName);

    res.status(200).json({ message: "Password updated successfully." });
  } catch (error) {
    next(error);
  }
};

// ✅ Login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { user, token, session } = await loginUser(
      { email, password },
      {
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      }
    );

    res.status(200).json({
      status: 200,
      message: "Login successful.",
      user: {
        id: user._id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      token,
      session,
    });
  } catch (error) {
    console.error("Login error:", error.message);
    next(error);
  }
};

// ✅ Logout
const logout = async (req, res, next) => {
  try {
    const { sid } = req.user;

    if (!sid) {
      return res
        .status(400)
        .json({ status: 400, message: "Session ID missing." });
    }

    await logoutUser(sid);

    res.status(200).json({ status: 200, message: "Logout successful." });
  } catch (error) {
    console.error("Logout error:", error.message);
    next(error);
  }
};

// ✅ Continue with Google
const continueWithGoogle = async (req, res, next) => {
  try {
    const profile = req.user;
    const { user, token } = await handleGoogleAuth(profile);
    res.status(200).json({ message: "Google sign-in successful", user, token });
  } catch (error) {
    next(error);
  }
};

// user-modificaton'

// GET logged-in user profile
const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.user.id);
    res.status(200).json({ status: "success", data: user });
  } catch (error) {
    next(error);
  }
};

// UPDATE user profile (fullName, phone)
const updateProfile = async (req, res, next) => {
  try {
    const updates = {
      fullName: req.body.fullName,
      phone: req.body.phone,
    };

    const updatedUser = await userService.updateUserProfile(
      req.user.id,
      updates
    );
    res.status(200).json({ status: "success", data: updatedUser });
  } catch (error) {
    next(error);
  }
};

// ADD bank account
const addBank = async (req, res, next) => {
  try {
    const bank = {
      bankName: req.body.bankName,
      accountNumber: req.body.accountNumber,
      bankCode: req.body.bankCode,
    };

    const userWithBank = await userService.addBankToUser(req.user.id, bank);
    res.status(200).json({ status: "success", data: userWithBank.banks });
  } catch (error) {
    next(error);
  }
};

// GET all user's banks
const getBanks = async (req, res, next) => {
  try {
    const banks = await userService.getUserBanks(req.user.id);
    res.status(200).json({ status: "success", data: banks });
  } catch (error) {
    next(error);
  }
};

// REMOVE a bank account
const removeBank = async (req, res, next) => {
  try {
    const { bankId } = req.params;
    const updatedUser = await userService.removeUserBank(req.user.id, bankId);
    res.status(200).json({ status: "success", data: updatedUser.banks });
  } catch (error) {
    next(error);
  }
};

// CHANGE password
const updatePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    const user = await userService.getUserById(req.user.id);
    if (!oldPassword || !user?.password) {
      return res
        .status(400)
        .json({ status: "error", message: "Missing password fields" });
    }

    const passwordMatches = await bcrypt.compare(oldPassword, user.password);
    if (!passwordMatches) {
      return res
        .status(400)
        .json({ status: "error", message: "Incorrect old password" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await userService.updatePassword(req.user.id, hashedPassword);

    res
      .status(200)
      .json({ status: "success", message: "Password updated successfully" });
  } catch (error) {
    next(error);
  }
};

// DELETE user account
const deleteUser = async (req, res, next) => {
  try {
    await userService.deleteUserAccount(req.user.id);
    res
      .status(200)
      .json({ status: "success", message: "Account deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// SET notification preference (email or push)
const setNotificationPreference = async (req, res, next) => {
  try {
    const { preference } = req.body;
    const updated = await userService.setNotificationPreference(
      req.user.id,
      preference
    );
    res
      .status(200)
      .json({ status: "success", data: updated.notificationPreference });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  verifyUserOtp,
  resendOtp: resendOtpController,
  forgotPassword,
  resetPassword,
  login,
  logout,
  continueWithGoogle,
  getProfile,
  updateProfile,
  addBank,
  getBanks,
  removeBank,
  updatePassword,
  deleteUser,
  setNotificationPreference,
};
