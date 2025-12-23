const { Channel, Message, Notification, Society } = require("../models");
const { asyncHandler, AppError, getUserRole } = require("../middleware");
const config = require("../config");

/**
 * @desc    Create a new channel
 * @route   POST /api/societies/:societyId/channels
 * @access  Private (Admin/Owner)
 */
const createChannel = asyncHandler(async (req, res) => {
  const { name, description, type, permissions } = req.body;
  const societyId = req.params.societyId;

  // Check if channel with same name exists
  const existingChannel = await Channel.findOne({
    society: societyId,
    name: name.toLowerCase(),
  });

  if (existingChannel) {
    throw new AppError("A channel with this name already exists", 400);
  }

  const channel = await Channel.create({
    name: name.toLowerCase(),
    description,
    type: type || config.channelTypes.GENERAL,
    society: societyId,
    createdBy: req.user._id,
    permissions: permissions || {
      canView: "members",
      canSend: type === config.channelTypes.ANNOUNCEMENT ? "admins" : "members",
    },
  });

  res.status(201).json({
    success: true,
    message: "Channel created successfully",
    data: { channel },
  });
});

/**
 * @desc    Get channels for a society
 * @route   GET /api/societies/:societyId/channels
 * @access  Public for public societies (shows default channels), Private otherwise
 */
const getChannels = asyncHandler(async (req, res) => {
  const societyId = req.params.societyId;

  // Fetch society to check if public
  const society = await Society.findById(societyId);
  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Determine user's role
  let userRole = null;
  if (req.user) {
    userRole = getUserRole(society, req.user._id);
  }

  // For private societies, non-members can only see that channels exist (all locked)
  const isPrivateSociety = !society.isPublic;
  const isMember = !!userRole;
  const isAdminOrOwner = ["admin", "owner"].includes(userRole);

  const channels = await Channel.find({
    society: societyId,
    isArchived: false,
  })
    .select(
      "name description type permissions lastActivity messageCount isDefault allowedMembers accessRequests"
    )
    .sort({ isDefault: -1, type: 1, name: 1 });

  let accessibleChannels = [];
  let lockedChannels = [];

  if (isAdminOrOwner) {
    // Admins and owners can access ALL channels
    accessibleChannels = channels.map((channel) => {
      const channelObj = channel.toObject();
      channelObj.hasAccess = true;
      channelObj.hasPendingRequest = false;
      channelObj.canRequestAccess = false;
      return channelObj;
    });
    // No locked channels for admins
    lockedChannels = [];
  } else if (userRole === "member") {
    // Members can access default channels + channels they have explicit access to
    channels.forEach((channel) => {
      // Check access: default channels are always accessible, non-default need explicit access
      const isDefaultChannel = channel.isDefault === true;
      const hasExplicitAccess =
        !isDefaultChannel &&
        channel.allowedMembers &&
        channel.allowedMembers.some(
          (memberId) => memberId.toString() === req.user._id.toString()
        );

      const hasAccess = isDefaultChannel || hasExplicitAccess;

      const channelObj = {
        _id: channel._id,
        name: channel.name,
        description: channel.description,
        type: channel.type,
        isDefault: channel.isDefault,
      };

      if (hasAccess) {
        channelObj.hasAccess = true;
        channelObj.hasPendingRequest = false;
        channelObj.canRequestAccess = false;
        accessibleChannels.push(channelObj);
      } else {
        // Locked channel - member can request access
        channelObj.hasAccess = false;
        channelObj.hasPendingRequest = channel.hasPendingRequest(req.user._id);
        channelObj.canRequestAccess = !channelObj.hasPendingRequest;
        channelObj.isLocked = true;
        lockedChannels.push(channelObj);
      }
    });
  } else if (!isPrivateSociety) {
    // Non-members in PUBLIC societies: can access default channels only
    channels.forEach((channel) => {
      const channelObj = {
        _id: channel._id,
        name: channel.name,
        description: channel.description,
        type: channel.type,
        isDefault: channel.isDefault,
      };

      // Explicitly check isDefault flag
      if (channel.isDefault === true) {
        // Only "announcements" and "general" should be default
        channelObj.hasAccess = true;
        accessibleChannels.push(channelObj);
      } else {
        // All non-default channels are locked for non-members
        channelObj.hasAccess = false;
        channelObj.isLocked = true;
        channelObj.canRequestAccess = false; // Must join society first
        lockedChannels.push(channelObj);
      }
    });
  } else {
    // Non-members in PRIVATE societies: ALL channels are locked (including default)
    channels.forEach((channel) => {
      lockedChannels.push({
        _id: channel._id,
        name: channel.name,
        type: channel.type,
        isDefault: channel.isDefault,
        hasAccess: false,
        isLocked: true,
        canRequestAccess: false, // Must join society first
      });
    });
    // No accessible channels for non-members in private societies
    accessibleChannels = [];
  }

  res.json({
    success: true,
    data: {
      channels: accessibleChannels,
      lockedChannels,
      isPublicSociety: society.isPublic,
      userRole,
    },
  });
});

/**
 * @desc    Get channel by ID
 * @route   GET /api/channels/:channelId
 * @access  Public for default channels in public societies, Private otherwise
 */
const getChannelById = asyncHandler(async (req, res) => {
  const channel = req.channel;
  const userRole = req.userSocietyRole;

  // Get recent messages
  const messages = await Message.find({
    channel: channel._id,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("sender", "name avatar")
    .populate("replyTo", "content sender");

  // Determine if user can send messages
  let canSend = false;
  if (userRole) {
    // For non-default channels, members need explicit access
    if (!channel.isDefault && userRole === "member") {
      canSend =
        channel.hasAccess(req.user._id) && channel.canUserSend(userRole);
    } else {
      canSend = channel.canUserSend(userRole);
    }
  }

  res.json({
    success: true,
    data: {
      channel,
      messages: messages.reverse(), // Return in chronological order
      canSend,
      userRole,
      isGuest: !req.user,
    },
  });
});

/**
 * @desc    Update channel
 * @route   PUT /api/channels/:channelId
 * @access  Private (Admin/Owner)
 */
const updateChannel = asyncHandler(async (req, res) => {
  const { name, description, permissions } = req.body;
  const channel = req.channel;

  // Cannot modify default channels' core settings
  if (channel.isDefault && name) {
    throw new AppError("Cannot rename default channels", 400);
  }

  const updatedChannel = await Channel.findByIdAndUpdate(
    channel._id,
    {
      ...(name && { name: name.toLowerCase() }),
      ...(description !== undefined && { description }),
      ...(permissions && { permissions }),
    },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: "Channel updated successfully",
    data: { channel: updatedChannel },
  });
});

/**
 * @desc    Delete channel
 * @route   DELETE /api/channels/:channelId
 * @access  Private (Admin/Owner)
 */
const deleteChannel = asyncHandler(async (req, res) => {
  const channel = req.channel;

  // Cannot delete default channels
  if (channel.isDefault) {
    throw new AppError("Cannot delete default channels", 400);
  }

  // Delete all messages in channel
  await Message.deleteMany({ channel: channel._id });

  // Delete channel
  await Channel.findByIdAndDelete(channel._id);

  res.json({
    success: true,
    message: "Channel deleted successfully",
  });
});

/**
 * @desc    Archive channel
 * @route   PUT /api/channels/:channelId/archive
 * @access  Private (Admin/Owner)
 */
const archiveChannel = asyncHandler(async (req, res) => {
  const channel = req.channel;

  if (channel.isDefault) {
    throw new AppError("Cannot archive default channels", 400);
  }

  channel.isArchived = true;
  await channel.save();

  res.json({
    success: true,
    message: "Channel archived successfully",
  });
});

/**
 * @desc    Unarchive channel
 * @route   PUT /api/channels/:channelId/unarchive
 * @access  Private (Admin/Owner)
 */
const unarchiveChannel = asyncHandler(async (req, res) => {
  const channel = await Channel.findById(req.params.channelId);

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  channel.isArchived = false;
  await channel.save();

  res.json({
    success: true,
    message: "Channel unarchived successfully",
  });
});

/**
 * @desc    Request access to a channel
 * @route   POST /api/channels/:channelId/request-access
 * @access  Private (Society Members)
 */
const requestChannelAccess = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const channel = await Channel.findById(req.params.channelId).populate(
    "society"
  );

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  // Check if user is a member of the society
  const society = channel.society;
  const userRole = getUserRole(society, req.user._id);

  if (!userRole) {
    throw new AppError("You must be a member of this society first", 403);
  }

  // Admins and owners already have access
  if (["admin", "owner"].includes(userRole)) {
    throw new AppError("You already have access to all channels", 400);
  }

  // Cannot request access to default channels
  if (channel.isDefault) {
    throw new AppError("Default channels are accessible to all members", 400);
  }

  // Check if already has access
  if (channel.hasAccess(req.user._id)) {
    throw new AppError("You already have access to this channel", 400);
  }

  // Check if already has pending request
  if (channel.hasPendingRequest(req.user._id)) {
    throw new AppError(
      "You already have a pending access request for this channel",
      400
    );
  }

  // Add access request
  await channel.addAccessRequest(req.user._id, message || "");

  // Notify admins
  const adminsToNotify = [society.owner, ...society.admins];
  for (const adminId of adminsToNotify) {
    await Notification.createNotification({
      recipient: adminId,
      type: "join_request",
      title: "Channel Access Request",
      message: `${req.user.name} has requested access to #${channel.name} in ${society.name}`,
      data: {
        society: society._id,
        channel: channel._id,
        sender: req.user._id,
      },
    });
  }

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    adminsToNotify.forEach((adminId) => {
      io.to(`user:${adminId}`).emit("new_notification", {
        type: "channel_access_request",
        channelId: channel._id,
        societyId: society._id,
        userId: req.user._id,
      });
    });
  }

  res.json({
    success: true,
    message: "Access request sent. Please wait for admin approval.",
  });
});

/**
 * @desc    Approve channel access request
 * @route   POST /api/channels/:channelId/approve-access/:userId
 * @access  Private (Admin/Owner)
 */
const approveChannelAccess = asyncHandler(async (req, res) => {
  const channel = await Channel.findById(req.params.channelId).populate(
    "society"
  );

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  const society = channel.society;
  const userRole = getUserRole(society, req.user._id);

  // Only admins and owners can approve
  if (!["admin", "owner"].includes(userRole)) {
    throw new AppError("Only admins can approve access requests", 403);
  }

  const userId = req.params.userId;

  // Check if user has pending request
  if (!channel.hasPendingRequest(userId)) {
    throw new AppError("No pending access request from this user", 400);
  }

  // Grant access
  await channel.grantAccess(userId);

  // Notify user
  await Notification.createNotification({
    recipient: userId,
    type: "join_approved",
    title: "Channel Access Approved",
    message: `Your request to access #${channel.name} in ${society.name} has been approved!`,
    data: {
      society: society._id,
      channel: channel._id,
    },
  });

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`user:${userId}`).emit("new_notification", {
      type: "channel_access_approved",
      channelId: channel._id,
      societyId: society._id,
    });
  }

  res.json({
    success: true,
    message: "Access granted successfully",
  });
});

/**
 * @desc    Reject channel access request
 * @route   POST /api/channels/:channelId/reject-access/:userId
 * @access  Private (Admin/Owner)
 */
const rejectChannelAccess = asyncHandler(async (req, res) => {
  const channel = await Channel.findById(req.params.channelId).populate(
    "society"
  );

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  const society = channel.society;
  const userRole = getUserRole(society, req.user._id);

  // Only admins and owners can reject
  if (!["admin", "owner"].includes(userRole)) {
    throw new AppError("Only admins can reject access requests", 403);
  }

  const userId = req.params.userId;

  // Check if user has pending request
  if (!channel.hasPendingRequest(userId)) {
    throw new AppError("No pending access request from this user", 400);
  }

  // Remove request
  await channel.removeAccessRequest(userId);

  // Notify user
  await Notification.createNotification({
    recipient: userId,
    type: "join_rejected",
    title: "Channel Access Rejected",
    message: `Your request to access #${channel.name} in ${society.name} was not approved.`,
    data: {
      society: society._id,
      channel: channel._id,
    },
  });

  // Emit socket event
  const io = req.app.get("io");
  if (io) {
    io.to(`user:${userId}`).emit("new_notification", {
      type: "channel_access_rejected",
      channelId: channel._id,
      societyId: society._id,
    });
  }

  res.json({
    success: true,
    message: "Access request rejected",
  });
});

/**
 * @desc    Get channel access requests
 * @route   GET /api/channels/:channelId/access-requests
 * @access  Private (Admin/Owner)
 */
const getChannelAccessRequests = asyncHandler(async (req, res) => {
  const channel = await Channel.findById(req.params.channelId)
    .populate("society")
    .populate("accessRequests.user", "name email avatar");

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  const society = channel.society;
  const userRole = getUserRole(society, req.user._id);

  // Only admins and owners can view requests
  if (!["admin", "owner"].includes(userRole)) {
    throw new AppError("Only admins can view access requests", 403);
  }

  res.json({
    success: true,
    data: { accessRequests: channel.accessRequests },
  });
});

/**
 * @desc    Revoke channel access from a user
 * @route   DELETE /api/channels/:channelId/access/:userId
 * @access  Private (Admin/Owner)
 */
const revokeChannelAccess = asyncHandler(async (req, res) => {
  const channel = await Channel.findById(req.params.channelId).populate(
    "society"
  );

  if (!channel) {
    throw new AppError("Channel not found", 404);
  }

  const society = channel.society;
  const userRole = getUserRole(society, req.user._id);

  // Only admins and owners can revoke
  if (!["admin", "owner"].includes(userRole)) {
    throw new AppError("Only admins can revoke access", 403);
  }

  const userId = req.params.userId;

  // Revoke access
  await channel.revokeAccess(userId);

  res.json({
    success: true,
    message: "Access revoked successfully",
  });
});

module.exports = {
  createChannel,
  getChannels,
  getChannelById,
  updateChannel,
  deleteChannel,
  archiveChannel,
  unarchiveChannel,
  requestChannelAccess,
  approveChannelAccess,
  rejectChannelAccess,
  getChannelAccessRequests,
  revokeChannelAccess,
};
