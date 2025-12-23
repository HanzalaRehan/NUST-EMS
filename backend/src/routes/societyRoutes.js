const express = require("express");
const router = express.Router();
const {
  societyController,
  channelController,
  messageController,
} = require("../controllers");
const {
  authenticate,
  optionalAuth,
  requireSocietyAccess,
  createSocietyValidation,
  updateSocietyValidation,
  createChannelValidation,
} = require("../middleware");

// @route   GET /api/societies
// @desc    Get all societies
// @access  Public (with optional auth for better results)
router.get("/", optionalAuth, societyController.getSocieties);

// @route   POST /api/societies
// @desc    Create a new society
// @access  Private
router.post(
  "/",
  authenticate,
  createSocietyValidation,
  societyController.createSociety
);

// @route   GET /api/societies/:societyId
// @desc    Get society by ID or slug
// @access  Public/Private
router.get("/:societyId", optionalAuth, societyController.getSocietyById);

// @route   PUT /api/societies/:societyId
// @desc    Update society
// @access  Private (Admin/Owner)
router.put(
  "/:societyId",
  authenticate,
  requireSocietyAccess("admin"),
  updateSocietyValidation,
  societyController.updateSociety
);

// @route   DELETE /api/societies/:societyId
// @desc    Delete society
// @access  Private (Admin/Owner)
router.delete(
  "/:societyId",
  authenticate,
  requireSocietyAccess("admin"),
  societyController.deleteSociety
);

// @route   POST /api/societies/:societyId/join
// @desc    Join society
// @access  Private
router.post("/:societyId/join", authenticate, societyController.joinSociety);

// @route   POST /api/societies/:societyId/leave
// @desc    Leave society
// @access  Private
router.post("/:societyId/leave", authenticate, societyController.leaveSociety);

// @route   GET /api/societies/:societyId/members
// @desc    Get society members
// @access  Private (Members)
router.get(
  "/:societyId/members",
  authenticate,
  requireSocietyAccess("member"),
  societyController.getMembers
);

// @route   PUT /api/societies/:societyId/members/:userId
// @desc    Manage member (promote/demote/remove)
// @access  Private (Admin/Owner)
router.put(
  "/:societyId/members/:userId",
  authenticate,
  requireSocietyAccess("admin"),
  societyController.manageMember
);

// Channel routes (nested under society)
// @route   GET /api/societies/:societyId/channels
// @desc    Get channels for a society
// @access  Public for public societies (shows default channels), Private otherwise
router.get("/:societyId/channels", optionalAuth, channelController.getChannels);

// @route   POST /api/societies/:societyId/channels
// @desc    Create a new channel
// @access  Private (Admin/Owner)
router.post(
  "/:societyId/channels",
  authenticate,
  requireSocietyAccess("admin"),
  createChannelValidation,
  channelController.createChannel
);

// @route   GET /api/societies/:societyId/messages/search
// @desc    Search messages in society
// @access  Private (Members)
router.get(
  "/:societyId/messages/search",
  authenticate,
  requireSocietyAccess("member"),
  messageController.searchMessages
);

module.exports = router;
