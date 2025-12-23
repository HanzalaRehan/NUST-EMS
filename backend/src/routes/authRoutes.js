const express = require("express");
const router = express.Router();
const { authController } = require("../controllers");
const {
  authenticate,
  registerValidation,
  loginValidation,
} = require("../middleware");

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post("/register", registerValidation, authController.register);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post("/login", loginValidation, authController.login);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get("/me", authenticate, authController.getMe);

// @route   PUT /api/auth/password
// @desc    Update password
// @access  Private
router.put("/password", authenticate, authController.updatePassword);

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post("/logout", authenticate, authController.logout);

module.exports = router;
