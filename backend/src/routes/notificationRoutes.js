const express = require("express");
const router = express.Router();
const { notificationController } = require("../controllers");
const { authenticate } = require("../middleware");

// All routes require authentication
router.use(authenticate);

// @route   GET /api/notifications
// @desc    Get user notifications
// @access  Private
router.get("/", notificationController.getNotifications);

// @route   GET /api/notifications/count
// @desc    Get unread notification count
// @access  Private
router.get("/count", notificationController.getUnreadCount);

// @route   PUT /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
router.put("/read-all", notificationController.markAllAsRead);

// @route   PUT /api/notifications/:notificationId/read
// @desc    Mark notification as read
// @access  Private
router.put("/:notificationId/read", notificationController.markAsRead);

// @route   DELETE /api/notifications/:notificationId
// @desc    Delete notification
// @access  Private
router.delete("/:notificationId", notificationController.deleteNotification);

// @route   DELETE /api/notifications
// @desc    Clear all notifications
// @access  Private
router.delete("/", notificationController.clearAllNotifications);

module.exports = router;
