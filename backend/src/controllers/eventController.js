const { Event } = require("../models");
const { asyncHandler, AppError } = require("../middleware");

/**
 * @desc    Create a new event
 * @route   POST /api/events
 * @access  Private
 */
const createEvent = asyncHandler(async (req, res) => {
  const { title, description, date, location, society, image, category, isPublic } = req.body;

  const event = await Event.create({
    title,
    description,
    date,
    location,
    society: society || req.params.societyId,
    createdBy: req.user._id,
    image,
    category: category || "other",
    isPublic: isPublic !== false,
  });

  await event.populate("createdBy", "name avatar");
  await event.populate("society", "name");

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: { event },
  });
});

/**
 * @desc    Get all events
 * @route   GET /api/events
 * @access  Public/Private (optional auth)
 */
const getEvents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category, search, society, upcoming } = req.query;

  // Build query
  const query = {};

  // Show public events or events from societies user is a member of
  if (req.user) {
    // If user is authenticated, show public events + events from their societies
    // For now, we'll show all public events and filter by society if provided
    if (society) {
      query.society = society;
    }
  } else {
    // For non-authenticated users, only show public events
    query.isPublic = true;
    if (society) {
      query.society = society;
    }
  }

  // Category filter
  if (category) {
    query.category = category;
  }

  // Search filter
  if (search) {
    query.$text = { $search: search };
  }

  // Upcoming events filter
  if (upcoming === "true") {
    query.date = { $gte: new Date() };
  }

  // Execute query
  const events = await Event.find(query)
    .populate("society", "name avatar")
    .populate("createdBy", "name avatar")
    .sort({ date: 1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Event.countDocuments(query);

  // Add user's attendee status for each event
  const eventsWithStatus = events.map((e) => {
    const event = e.toObject();
    return {
      ...event,
      isAttendee: req.user ? e.isAttendee(req.user._id) : false,
    };
  });

  res.json({
    success: true,
    data: {
      events: eventsWithStatus,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * @desc    Get event by ID
 * @route   GET /api/events/:eventId
 * @access  Public/Private
 */
const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId)
    .populate("society", "name avatar description")
    .populate("createdBy", "name avatar")
    .populate("attendees.user", "name avatar");

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Check if user is attendee
  const isAttendee = req.user ? event.isAttendee(req.user._id) : false;

  res.json({
    success: true,
    data: {
      event: {
        ...event.toObject(),
        isAttendee,
      },
    },
  });
});

/**
 * @desc    Update event
 * @route   PUT /api/events/:eventId
 * @access  Private (Creator/Admin/Owner of society)
 */
const updateEvent = asyncHandler(async (req, res) => {
  const { title, description, date, location, image, category, isPublic } = req.body;

  const event = await Event.findById(req.params.eventId).populate("society");

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Check if user is creator or admin/owner of society
  const isCreator = event.createdBy.toString() === req.user._id.toString();
  const isAdminOrOwner =
    event.society.isOwner(req.user._id) || event.society.isAdmin(req.user._id);

  if (!isCreator && !isAdminOrOwner) {
    throw new AppError("You don't have permission to update this event", 403);
  }

  const updatedEvent = await Event.findByIdAndUpdate(
    req.params.eventId,
    {
      ...(title && { title }),
      ...(description && { description }),
      ...(date && { date }),
      ...(location && { location }),
      ...(image !== undefined && { image }),
      ...(category && { category }),
      ...(isPublic !== undefined && { isPublic }),
    },
    { new: true, runValidators: true }
  )
    .populate("society", "name avatar")
    .populate("createdBy", "name avatar");

  res.json({
    success: true,
    message: "Event updated successfully",
    data: { event: updatedEvent },
  });
});

/**
 * @desc    Delete event
 * @route   DELETE /api/events/:eventId
 * @access  Private (Creator/Admin/Owner of society)
 */
const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId).populate("society");

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Check if user is creator or admin/owner of society
  const isCreator = event.createdBy.toString() === req.user._id.toString();
  const isAdminOrOwner =
    event.society.isOwner(req.user._id) || event.society.isAdmin(req.user._id);

  if (!isCreator && !isAdminOrOwner) {
    throw new AppError("You don't have permission to delete this event", 403);
  }

  await Event.findByIdAndDelete(req.params.eventId);

  res.json({
    success: true,
    message: "Event deleted successfully",
  });
});

/**
 * @desc    Join event (register as attendee)
 * @route   POST /api/events/:eventId/join
 * @access  Private
 */
const joinEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Check if already an attendee
  if (event.isAttendee(req.user._id)) {
    throw new AppError("You are already registered for this event", 400);
  }

  await event.addAttendee(req.user._id);

  res.json({
    success: true,
    message: "Successfully registered for the event",
  });
});

/**
 * @desc    Leave event (unregister as attendee)
 * @route   POST /api/events/:eventId/leave
 * @access  Private
 */
const leaveEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  // Check if user is an attendee
  if (!event.isAttendee(req.user._id)) {
    throw new AppError("You are not registered for this event", 400);
  }

  await event.removeAttendee(req.user._id);

  res.json({
    success: true,
    message: "Successfully unregistered from the event",
  });
});

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  joinEvent,
  leaveEvent,
};

