const express = require("express");
const router = express.Router();
const { eventController } = require("../controllers");
const { authenticate, optionalAuth } = require("../middleware");

// @route   GET /api/events
// @desc    Get all events
// @access  Public/Private (optional auth)
router.get("/", optionalAuth, eventController.getEvents);

// @route   POST /api/events
// @desc    Create a new event
// @access  Private
router.post("/", authenticate, eventController.createEvent);

// @route   GET /api/events/:eventId
// @desc    Get event by ID
// @access  Public/Private
router.get("/:eventId", optionalAuth, eventController.getEventById);

// @route   PUT /api/events/:eventId
// @desc    Update event
// @access  Private (Creator/Admin/Owner)
router.put("/:eventId", authenticate, eventController.updateEvent);

// @route   DELETE /api/events/:eventId
// @desc    Delete event
// @access  Private (Creator/Admin/Owner)
router.delete("/:eventId", authenticate, eventController.deleteEvent);

// @route   POST /api/events/:eventId/join
// @desc    Join event (register as attendee)
// @access  Private
router.post("/:eventId/join", authenticate, eventController.joinEvent);

// @route   POST /api/events/:eventId/leave
// @desc    Leave event (unregister as attendee)
// @access  Private
router.post("/:eventId/leave", authenticate, eventController.leaveEvent);

module.exports = router;

