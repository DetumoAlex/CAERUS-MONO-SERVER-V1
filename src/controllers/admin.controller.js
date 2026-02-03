const bcrypt = require("bcrypt");
const User = require("../models/user.model");
const dotenv = require("dotenv");
dotenv.config();
const {registerUser} = require("../services/auth.service")
const {
  getAllUsersService,
  getSingleUserService,
  disableUserService,
  enableUserService,
} = require("../services/admin.service");

const registerAdmin = async (req, res) => {
  try {
    const { email, password, fullName } = req.body;

    // Check if any admin already exists
    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      return res.status(403).json({
        status: 403,
        message:
          "An admin already exists. Please use an invite code to register a new admin.",
      });
    }

    const { user } = await registerUser({
      email,
      password,
      fullName,
      role: "admin",
      isVerified: true,
    });

    res.status(201).json({ message: "Admin registered successfully", user });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const createAdmin = async (req, res) => {
  try {
    const { email, password, fullName, adminInviteCode } = req.body;

    // Validate the secret invite code
    if (adminInviteCode !== process.env.ADMIN_INVITE_CODE) {
      return res
        .status(403)
        .json({ status: 403, message: "Invalid admin invite code" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ status: 400, message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new admin user
    const newAdmin = await User.create({
      fullName,
      email,
      password: hashedPassword,
      role: "admin",
      isVerified: true,
    });

    return res.status(201).json({
      status: 201,
      message: "Admin registered.",
      admin: {
        id: user._id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isVerified: user.isVerified,
      }
    });
  } catch (error) {
    console.error("Register Admin Error:", error.message);
    res.status(500).json({ status: 500, message: "Server error" });
  }
};

// POST /admin/verify/:userId
// const verifyAdmin = async (req, res) => {
//   try {
//     // Only allow verified admins to verify others
//     if (req.user.role !== "admin" || !req.user.isVerified) {
//       return res
//         .status(403)
//         .json({ message: "Only verified admins can verify other admins." });
//     }

//     const { userId } = req.params;

//     const user = await User.findById(userId);
//     if (!user || user.role !== "admin") {
//       return res.status(404).json({ message: "Admin not found" });
//     }

//     if (user.isVerified) {
//       return res.status(400).json({ message: "Admin is already verified" });
//     }

//     user.isVerified = true;
//     await user.save();

//     res.status(200).json({ message: "Admin verified successfully", user });
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// };

const getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: "admin" }).select("-password"); // exclude passwords
    res.status(200).json({ message: "Admins fetched successfully", admins });
  } catch (error) {
    console.error("Error fetching admins:", error.message);
    res.status(500).json({ message: "Server error while fetching admins" });
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, isVerified, search } = req.query;

    const data = await getAllUsersService({ page, limit, isVerified, search });

    res.status(200).json({
      status: 200,
      message: "Users fetched successfully.",
      data: data.users,
      meta: {
        totalUsers: data.total,
        verifiedUsers: data.verifiedCount,
        unverifiedUsers: data.unverifiedCount,
        currentPage: data.currentPage,
        pageSize: data.pageSize,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await getSingleUserService(req.params.id);

    if (!user)
      return res.status(404).json({ status: 404, message: "User not found" });

    res.status(200).json({ status: 200, data: user });
  } catch (error) {
    next(error);
  }
};

const disableUser = async (req, res, next) => {
  try {
    const user = await disableUserService(req.params.id);

    if (!user)
      return res.status(404).json({ status: 404, message: "User not found" });

    res.status(200).json({ status: 200, message: "User has been disabled." });
  } catch (error) {
    next(error);
  }
};

const enableUser = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await enableUserService(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.isDisabled) {
      return res.status(400).json({ message: "User is already enabled" });
    }

    return res.status(200).json({ message: "User enabled successfully", user });
  } catch (error) {
    console.error("Enable user error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createAdmin,
  registerAdmin,
  // verifyAdmin,
  getAllAdmins,
  getAllUsers,
  getUserById,
  disableUser,
  enableUser,
};
