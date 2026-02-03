const express = require("express");
const passport = require("passport");
const router = express.Router();

// Controllers
const authController = require("../controllers/auth.controller");
const {
  getProfile,
  updateProfile,
  addBank,
  getBanks,
  removeBank,
  updatePassword,
  deleteUser,
  setNotificationPreference,
} = require("../controllers/auth.controller");

// Validations
const {
  schemas,
  validate,
  updateProfileSchema,
  addBankSchema,
  updatePasswordSchema,
  notificationPreferenceSchema,
} = require("../validations/auth.validation");
const {
  authMiddleware,
  authorizeAdmin,
} = require("../middlewares/auth.middleware");
const {
  registerAdmin,
  createAdmin,
  // verifyAdmin,
  getAllAdmins,
  getAllUsers,
  getUserById,
  disableUser,
  enableUser,
} = require("../controllers/admin.controller");
const { loginUser } = require("../services/auth.service");

// Auth routes

// Register user + send OTP
router.post("/register", validate(schemas.register), authController.register);

// Login user and get token
router.post("/login", validate(schemas.login), authController.login);

// Resend OTP to user
router.post(
  "/resend-otp",
  validate(schemas.requestOtp),
  authController.resendOtp
);

// Verify OTP
router.post(
  "/verify-otp",
  validate(schemas.verifyOtp),
  authController.verifyUserOtp
);

// Forgot password — send OTP
router.post(
  "/forgot-password",
  validate(schemas.forgotPassword),
  (req, res, next) => {
    console.log("🔍 Forgot password endpoint hit with:", req.body);
    next();
  },
  authController.forgotPassword
);

// Reset password
router.post(
  "/reset-password",
  validate(schemas.resetPassword),
  authController.resetPassword
);

// Google OAuth callback (for browser-based OAuth redirect flow)

router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
  })
);

router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.CLIENT_URL}/login?error=google_auth_failed`,
    session: false,
  }),
  async (req, res) => {
    try {
      const user = req.user;

      console.log('✅ Google OAuth successful for:', user.email);

      // ✅ Use existing loginUser service
      const result = await loginUser(
        { 
          isGoogleAuth: true, 
          user: user 
        },
        {
          ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || 'Unknown',
        }
      );

      const { token, session } = result;

      // Prepare user data for frontend
      const userData = {
        id: user._id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        profilePicture: user.profilePicture,
      };

      console.log('✅ Redirecting to frontend with token');

      // Redirect to frontend with token and user data
      const redirectUrl = `${process.env.CLIENT_URL}/auth/google/success?token=${token}&user=${encodeURIComponent(JSON.stringify(userData))}&session=${encodeURIComponent(JSON.stringify(session))}`;

      res.redirect(redirectUrl);
      
    } catch (error) {
      console.error('❌ Google callback error:', error);
      res.redirect(`${process.env.CLIENT_URL}/login?error=authentication_failed`);
    }
  }
);

router.post("/logout", authMiddleware, authController.logout);

// Admin routes

// First admin registration (one-time)
router.post("/admin/register", registerAdmin);

// Invite-only admin creation (requires code)
router.post("/admin/create", createAdmin);

// Verify invited admin
// router.patch("/admin/verify/:userId", authMiddleware, verifyAdmin);

// Simple test route
router.get("/admin", authMiddleware, authorizeAdmin, (req, res) => {
  res.status(200).json({ message: "Welcome Admin!" });
});

router.get("/admin/all", authMiddleware, authorizeAdmin, getAllAdmins);
router.get("/users", authMiddleware, authorizeAdmin, getAllUsers);
router.get("/users/:id", authMiddleware, authorizeAdmin, getUserById);
router.patch("/users/:id/disable", authMiddleware, authorizeAdmin, disableUser);
router.patch("/users/:id/enable", authMiddleware, authorizeAdmin, enableUser);

// user-modification routes

// All routes require user to be logged in
router.use(authMiddleware);

// GET user profile
router.get("/profile", getProfile);

// UPDATE user profile
router.put("/profile", validate(updateProfileSchema), updateProfile);

// ADD a bank account
router.post("/bank", validate(addBankSchema), addBank);

// GET user's bank accounts
router.get("/user-banks", getBanks);

// REMOVE a bank account
router.delete("/bank/:bankId", removeBank);

// CHANGE password
router.put("/change-password", validate(updatePasswordSchema), updatePassword);

// DELETE user account
router.delete("/delete", deleteUser);

// SET notification preference
router.put(
  "/notification",
  validate(notificationPreferenceSchema),
  setNotificationPreference
);

module.exports = router;
