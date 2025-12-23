const { User } = require("../models");
const { asyncHandler, AppError } = require("../middleware");

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "societies.society",
    "name slug avatar category memberCount"
  );

  res.json({
    success: true,
    data: { user },
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, studentId, department, avatar } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      ...(name && { name }),
      ...(bio !== undefined && { bio }),
      ...(studentId !== undefined && { studentId }),
      ...(department !== undefined && { department }),
      ...(avatar !== undefined && { avatar }),
    },
    { new: true, runValidators: true }
  ).populate("societies.society", "name slug avatar category");

  res.json({
    success: true,
    message: "Profile updated successfully",
    data: { user },
  });
});

/**
 * @desc    Get user by ID
 * @route   GET /api/users/:userId
 * @access  Private
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).select(
    "name avatar bio department societies"
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  res.json({
    success: true,
    data: { user },
  });
});

/**
 * @desc    Get user's societies
 * @route   GET /api/users/societies
 * @access  Private
 */
const getUserSocieties = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "societies.society",
    select: "name slug avatar category description memberCount isPublic",
  });

  const societies = user.societies.map((s) => ({
    ...s.society.toObject(),
    role: s.role,
    joinedAt: s.joinedAt,
  }));

  res.json({
    success: true,
    data: { societies },
  });
});

/**
 * @desc    Search users
 * @route   GET /api/users/search
 * @access  Private
 */
const searchUsers = asyncHandler(async (req, res) => {
  const { q, limit = 10 } = req.query;

  if (!q || q.length < 2) {
    return res.json({
      success: true,
      data: { users: [] },
    });
  }

  const users = await User.find({
    $or: [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ],
    _id: { $ne: req.user._id }, // Exclude current user
    isActive: true,
  })
    .select("name email avatar")
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: { users },
  });
});

/**
 * @desc    Deactivate account
 * @route   DELETE /api/users/account
 * @access  Private
 */
const deactivateAccount = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { isActive: false });

  res.json({
    success: true,
    message: "Account deactivated successfully",
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getUserById,
  getUserSocieties,
  searchUsers,
  deactivateAccount,
};
