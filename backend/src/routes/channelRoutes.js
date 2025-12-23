const express = require("express");
const router = express.Router();
const { channelController, messageController } = require("../controllers");
const {
  authenticate,
  optionalAuth,
  requireChannelAccess,
  createMessageValidation,
} = require("../middleware");

// @route   GET /api/channels/:channelId
// @desc    Get channel by ID
// @access  Public for default channels in public societies, Private otherwise
router.get(
  "/:channelId",
  optionalAuth,
  requireChannelAccess("view"),
  channelController.getChannelById
);

// @route   PUT /api/channels/:channelId
// @desc    Update channel
// @access  Private (Admin/Owner)
router.put(
  "/:channelId",
  authenticate,
  requireChannelAccess("view"),
  channelController.updateChannel
);

// @route   DELETE /api/channels/:channelId
// @desc    Delete channel
// @access  Private (Admin/Owner)
router.delete(
  "/:channelId",
  authenticate,
  requireChannelAccess("view"),
  channelController.deleteChannel
);

// @route   PUT /api/channels/:channelId/archive
// @desc    Archive channel
// @access  Private (Admin/Owner)
router.put(
  "/:channelId/archive",
  authenticate,
  requireChannelAccess("view"),
  channelController.archiveChannel
);

// @route   PUT /api/channels/:channelId/unarchive
// @desc    Unarchive channel
// @access  Private (Admin/Owner)
router.put(
  "/:channelId/unarchive",
  authenticate,
  channelController.unarchiveChannel
);

// Message routes (nested under channel)
// @route   GET /api/channels/:channelId/messages
// @desc    Get messages for a channel
// @access  Public for default channels in public societies, Private otherwise
router.get(
  "/:channelId/messages",
  optionalAuth,
  requireChannelAccess("view"),
  messageController.getMessages
);

// @route   POST /api/channels/:channelId/messages
// @desc    Send a message
// @access  Private (Members with send permission)
router.post(
  "/:channelId/messages",
  authenticate,
  requireChannelAccess("send"),
  createMessageValidation,
  messageController.sendMessage
);

// Channel access management routes
// @route   POST /api/channels/:channelId/request-access
// @desc    Request access to a channel
// @access  Private (Society Members)
router.post(
  "/:channelId/request-access",
  authenticate,
  channelController.requestChannelAccess
);

// @route   GET /api/channels/:channelId/access-requests
// @desc    Get channel access requests
// @access  Private (Admin/Owner)
router.get(
  "/:channelId/access-requests",
  authenticate,
  channelController.getChannelAccessRequests
);

// @route   POST /api/channels/:channelId/approve-access/:userId
// @desc    Approve channel access request
// @access  Private (Admin/Owner)
router.post(
  "/:channelId/approve-access/:userId",
  authenticate,
  channelController.approveChannelAccess
);

// @route   POST /api/channels/:channelId/reject-access/:userId
// @desc    Reject channel access request
// @access  Private (Admin/Owner)
router.post(
  "/:channelId/reject-access/:userId",
  authenticate,
  channelController.rejectChannelAccess
);

// @route   DELETE /api/channels/:channelId/access/:userId
// @desc    Revoke channel access from a user
// @access  Private (Admin/Owner)
router.delete(
  "/:channelId/access/:userId",
  authenticate,
  channelController.revokeChannelAccess
);

module.exports = router;
