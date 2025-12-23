const express = require("express");
const router = express.Router();
const { userController } = require("../controllers");
const { authenticate, updateProfileValidation } = require("../middleware");

// All routes require authentication
router.use(authenticate);

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get("/profile", userController.getProfile);

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put("/profile", updateProfileValidation, userController.updateProfile);

// @route   GET /api/users/societies
// @desc    Get user's societies
// @access  Private
router.get("/societies", userController.getUserSocieties);

// @route   GET /api/users/search
// @desc    Search users
// @access  Private
router.get("/search", userController.searchUsers);

// @route   GET /api/users/:userId
// @desc    Get user by ID
// @access  Private
router.get("/:userId", userController.getUserById);

// @route   DELETE /api/users/account
// @desc    Deactivate account
// @access  Private
router.delete("/account", userController.deactivateAccount);

module.exports = router;
