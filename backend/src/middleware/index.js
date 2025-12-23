const { authenticate, optionalAuth, generateToken } = require("./auth");
const {
  requireSocietyAccess,
  checkSocietyVisibility,
  getUserRole,
} = require("./societyAccess");
const { requireChannelAccess } = require("./channelAccess");
const {
  errorHandler,
  notFound,
  asyncHandler,
  AppError,
} = require("./errorHandler");
const validators = require("./validators");

module.exports = {
  // Auth
  authenticate,
  optionalAuth,
  generateToken,

  // Society access
  requireSocietyAccess,
  checkSocietyVisibility,
  getUserRole,

  // Channel access
  requireChannelAccess,

  // Error handling
  errorHandler,
  notFound,
  asyncHandler,
  AppError,

  // Validators
  ...validators,
};
