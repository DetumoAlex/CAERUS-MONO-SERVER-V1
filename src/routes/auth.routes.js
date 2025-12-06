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
  verifyAdmin,
  getAllAdmins,
  getAllUsers,
  getUserById,
  disableUser,
  enableUser,
} = require("../controllers/admin.controller");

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
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Callback URL Google will hit after auth
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/login",
  }),
  authController.continueWithGoogle
);

router.post("/logout", authMiddleware, authController.logout);

// Admin routes

// First admin registration (one-time)
router.post("/admin/register", registerAdmin);

// Invite-only admin creation (requires code)
router.post("/admin/create", createAdmin);

// Verify invited admin
router.patch("/admin/verify/:userId", authMiddleware, verifyAdmin);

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
