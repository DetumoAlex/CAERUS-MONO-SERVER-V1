const User = require("../models/user.model");

exports.getAllUsersService = async ({
  page = 1,
  limit = 10,
  isVerified,
  search,
}) => {
  const query = {};

  if (isVerified !== undefined) {
    query.isVerified = isVerified === "true";
  }

  if (search) {
    query.$or = [
      { fullName: new RegExp(search, "i") },
      { email: new RegExp(search, "i") },
    ];
  }

  const skip = (page - 1) * limit;

  const [users, total, verifiedCount, unverifiedCount] = await Promise.all([
    User.find(query).skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 }),
    User.countDocuments(query),
    User.countDocuments({ ...query, isVerified: true }),
    User.countDocuments({ ...query, isVerified: false }),
  ]);

  return {
    users,
    total,
    verifiedCount,
    unverifiedCount,
    currentPage: parseInt(page),
    pageSize: parseInt(limit),
  };
};

exports.getSingleUserService = async (userId) => {
  return await User.findById(userId);
};

exports.disableUserService = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  user.isDisabled = true;
  await user.save();
  return user;
};

exports.enableUserService = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  user.isDisabled = false;
  await user.save();
  return user;
};
