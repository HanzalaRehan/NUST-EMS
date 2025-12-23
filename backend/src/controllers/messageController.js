const { Message, Channel, Notification, Society } = require("../models");
const { asyncHandler, AppError } = require("../middleware");

/**
 * @desc    Send a message
 * @route   POST /api/channels/:channelId/messages
 * @access  Private (Members with send permission)
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { content, replyTo } = req.body;
  const channel = req.channel;
  const society = req.society;

  // Create message
  const message = await Message.create({
    content,
    channel: channel._id,
    society: society._id,
    sender: req.user._id,
    senderRole: req.userSocietyRole,
    type:
      channel.type === "announcement" || channel.type === "announcements"
        ? "announcement"
        : "text",
    replyTo: replyTo || null,
  });

  // Update channel
  channel.lastMessage = message._id;
  channel.messageCount += 1;
  channel.lastActivity = new Date();
  await channel.save();

  // Populate sender info
  await message.populate("sender", "name avatar");
  if (replyTo) {
    await message.populate("replyTo", "content sender");
  }

  // Get full society data for notifications
  const fullSociety = await Society.findById(society._id).populate(
    "members.user",
    "_id"
  );

  // Create notifications for all society members (except sender)
  const recipientIds = [
    fullSociety.owner,
    ...fullSociety.admins,
    ...fullSociety.members.map((m) => m.user._id || m.user),
  ].filter((id) => id.toString() !== req.user._id.toString());

  // Remove duplicates
  const uniqueRecipients = [
    ...new Set(recipientIds.map((id) => id.toString())),
  ];

  // Create notifications for all messages (not just announcements)
  for (const recipientId of uniqueRecipients) {
    const isAnnouncement =
      channel.type === "announcement" || channel.type === "announcements";
    await Notification.createNotification({
      recipient: recipientId,
      type: isAnnouncement ? "announcement" : "new_message",
      title: isAnnouncement
        ? `📢 Announcement in ${society.name}`
        : `New message in ${society.name}`,
      message: `#${channel.name} • ${req.user.name}: ${content.substring(
        0,
        80
      )}${content.length > 80 ? "..." : ""}`,
      data: {
        society: society._id,
        channel: channel._id,
        message: message._id,
        sender: req.user._id,
      },
    });
  }

  // Emit socket event (handled by socket service)
  const io = req.app.get("io");
  if (io) {
    io.to(`channel:${channel._id}`).emit("new_message", {
      message,
      channelId: channel._id,
      societyId: society._id,
    });

    // Emit notification to all society members
    uniqueRecipients.forEach((recipientId) => {
      io.to(`user:${recipientId}`).emit("new_notification", {
        type:
          channel.type === "announcement" || channel.type === "announcements"
            ? "announcement"
            : "new_message",
        channelId: channel._id,
        societyId: society._id,
      });
    });
  }

  res.status(201).json({
    success: true,
    data: { message },
  });
});

/**
 * @desc    Get messages for a channel
 * @route   GET /api/channels/:channelId/messages
 * @access  Private (Members with view permission)
 */
const getMessages = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, before, after } = req.query;
  const channel = req.channel;

  // Build query
  const query = {
    channel: channel._id,
    isDeleted: false,
  };

  // Cursor-based pagination
  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }
  if (after) {
    query.createdAt = { $gt: new Date(after) };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .populate("sender", "name avatar")
    .populate("replyTo", "content sender");

  const total = await Message.countDocuments({
    channel: channel._id,
    isDeleted: false,
  });

  res.json({
    success: true,
    data: {
      messages: messages.reverse(), // Return in chronological order
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        hasMore: page * limit < total,
      },
    },
  });
});

/**
 * @desc    Get single message
 * @route   GET /api/messages/:messageId
 * @access  Private
 */
const getMessageById = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.messageId)
    .populate("sender", "name avatar")
    .populate("replyTo", "content sender");

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  res.json({
    success: true,
    data: { message },
  });
});

/**
 * @desc    Edit message
 * @route   PUT /api/messages/:messageId
 * @access  Private (Message owner only)
 */
const editMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const message = await Message.findById(req.params.messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  // Check if user owns the message
  if (message.sender.toString() !== req.user._id.toString()) {
    throw new AppError("You can only edit your own messages", 403);
  }

  // Check if message is deleted
  if (message.isDeleted) {
    throw new AppError("Cannot edit a deleted message", 400);
  }

  // Edit message
  await message.edit(content);
  await message.populate("sender", "name avatar");

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`channel:${message.channel}`).emit("message_edited", {
      message,
      channelId: message.channel,
    });
  }

  res.json({
    success: true,
    message: "Message updated successfully",
    data: { message },
  });
});

/**
 * @desc    Delete message
 * @route   DELETE /api/messages/:messageId
 * @access  Private (Message owner or Admin)
 */
const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.messageId).populate({
    path: "channel",
    populate: { path: "society" },
  });

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  const society = message.channel.society;
  const isOwner = message.sender.toString() === req.user._id.toString();
  const isAdmin = society.hasAdminPrivileges(req.user._id);

  // Check permission
  if (!isOwner && !isAdmin) {
    throw new AppError(
      "You do not have permission to delete this message",
      403
    );
  }

  // Soft delete
  await message.softDelete(req.user._id);

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`channel:${message.channel._id}`).emit("message_deleted", {
      messageId: message._id,
      channelId: message.channel._id,
    });
  }

  res.json({
    success: true,
    message: "Message deleted successfully",
  });
});

/**
 * @desc    Add reaction to message
 * @route   POST /api/messages/:messageId/reactions
 * @access  Private
 */
const addReaction = asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  const message = await Message.findById(req.params.messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  await message.addReaction(emoji, req.user._id);

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`channel:${message.channel}`).emit("reaction_added", {
      messageId: message._id,
      emoji,
      userId: req.user._id,
    });
  }

  res.json({
    success: true,
    message: "Reaction added",
  });
});

/**
 * @desc    Remove reaction from message
 * @route   DELETE /api/messages/:messageId/reactions/:emoji
 * @access  Private
 */
const removeReaction = asyncHandler(async (req, res) => {
  const { emoji } = req.params;
  const message = await Message.findById(req.params.messageId);

  if (!message) {
    throw new AppError("Message not found", 404);
  }

  await message.removeReaction(emoji, req.user._id);

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`channel:${message.channel}`).emit("reaction_removed", {
      messageId: message._id,
      emoji,
      userId: req.user._id,
    });
  }

  res.json({
    success: true,
    message: "Reaction removed",
  });
});

/**
 * @desc    Search messages
 * @route   GET /api/societies/:societyId/messages/search
 * @access  Private (Members)
 */
const searchMessages = asyncHandler(async (req, res) => {
  const { q, channelId, page = 1, limit = 20 } = req.query;
  const societyId = req.params.societyId;

  if (!q || q.length < 2) {
    return res.json({
      success: true,
      data: { messages: [] },
    });
  }

  const query = {
    society: societyId,
    isDeleted: false,
    content: { $regex: q, $options: "i" },
  };

  if (channelId) {
    query.channel = channelId;
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .populate("sender", "name avatar")
    .populate("channel", "name");

  res.json({
    success: true,
    data: { messages },
  });
});

module.exports = {
  sendMessage,
  getMessages,
  getMessageById,
  editMessage,
  deleteMessage,
  addReaction,
  removeReaction,
  searchMessages,
};
