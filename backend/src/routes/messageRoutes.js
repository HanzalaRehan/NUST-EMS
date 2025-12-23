const express = require("express");
const router = express.Router();
const { messageController } = require("../controllers");
const { authenticate, updateMessageValidation } = require("../middleware");

// All routes require authentication
router.use(authenticate);

// @route   GET /api/messages/:messageId
// @desc    Get message by ID
// @access  Private
router.get("/:messageId", messageController.getMessageById);

// @route   PUT /api/messages/:messageId
// @desc    Edit message
// @access  Private (Message owner only)
router.put(
  "/:messageId",
  updateMessageValidation,
  messageController.editMessage
);

// @route   DELETE /api/messages/:messageId
// @desc    Delete message
// @access  Private (Message owner or Admin)
router.delete("/:messageId", messageController.deleteMessage);

// @route   POST /api/messages/:messageId/reactions
// @desc    Add reaction to message
// @access  Private
router.post("/:messageId/reactions", messageController.addReaction);

// @route   DELETE /api/messages/:messageId/reactions/:emoji
// @desc    Remove reaction from message
// @access  Private
router.delete("/:messageId/reactions/:emoji", messageController.removeReaction);

module.exports = router;
