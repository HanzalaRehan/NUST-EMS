const { validationResult, body, param, query } = require("express-validator");

/**
 * Validate request and return errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// Auth validations
const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  validate,
];

const loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
  validate,
];

// Society validations
const createSocietyValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Society name is required")
    .isLength({ min: 3, max: 100 })
    .withMessage("Society name must be between 3 and 100 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters"),
  body("category")
    .optional()
    .isIn(["academic", "cultural", "sports", "technical", "social", "other"])
    .withMessage("Invalid category"),
  body("isPublic")
    .optional()
    .isBoolean()
    .withMessage("isPublic must be a boolean"),
  validate,
];

const updateSocietyValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Society name must be between 3 and 100 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters"),
  body("category")
    .optional()
    .isIn(["academic", "cultural", "sports", "technical", "social", "other"])
    .withMessage("Invalid category"),
  body("isPublic")
    .optional()
    .isBoolean()
    .withMessage("isPublic must be a boolean"),
  validate,
];

// Channel validations
const createChannelValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Channel name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Channel name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z0-9-_ ]+$/)
    .withMessage(
      "Channel name can only contain letters, numbers, spaces, hyphens, and underscores"
    ),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Description cannot exceed 200 characters"),
  body("type")
    .optional()
    .isIn([
      "announcements",
      "text",
      "events",
      "announcement",
      "general",
      "discussion",
    ])
    .withMessage("Invalid channel type"),
  validate,
];

// Message validations
const createMessageValidation = [
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Message content is required")
    .isLength({ max: 2000 })
    .withMessage("Message cannot exceed 2000 characters"),
  validate,
];

const updateMessageValidation = [
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Message content is required")
    .isLength({ max: 2000 })
    .withMessage("Message cannot exceed 2000 characters"),
  validate,
];

// Profile validations
const updateProfileValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),
  body("bio")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Bio cannot exceed 200 characters"),
  body("studentId").optional().trim(),
  body("department").optional().trim(),
  validate,
];

// Pagination validation
const paginationValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
  validate,
];

// Object ID validation
const objectIdValidation = (paramName) => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  createSocietyValidation,
  updateSocietyValidation,
  createChannelValidation,
  createMessageValidation,
  updateMessageValidation,
  updateProfileValidation,
  paginationValidation,
  objectIdValidation,
};
