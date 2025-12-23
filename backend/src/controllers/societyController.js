const { Society, Channel, User, Notification } = require("../models");
const { asyncHandler, AppError, getUserRole } = require("../middleware");

/**
 * @desc    Create a new society
 * @route   POST /api/societies
 * @access  Private
 */
const createSociety = asyncHandler(async (req, res) => {
  const { name, description, category, isPublic } = req.body;

  // Create society
  const society = await Society.create({
    name,
    description,
    category: category || "other",
    isPublic: isPublic !== false,
    owner: req.user._id,
    memberCount: 1,
  });

  // Create default channels
  await Channel.createDefaultChannels(society._id, req.user._id);

  // Add society to user's societies
  await User.findByIdAndUpdate(req.user._id, {
    $push: {
      societies: {
        society: society._id,
        role: "owner",
        joinedAt: new Date(),
      },
    },
  });

  // Populate owner
  await society.populate("owner", "name email avatar");

  res.status(201).json({
    success: true,
    message: "Society created successfully",
    data: { society },
  });
});

/**
 * @desc    Get all societies (public + joined)
 * @route   GET /api/societies
 * @access  Public/Private (optional auth)
 */
const getSocieties = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category, search, filter } = req.query;

  // Build query
  const query = {};

  // Show all societies (public and private) so users can discover them
  // Private societies can be seen but not joined without approval
  if (req.user) {
    const userSocietyIds = req.user.societies.map((s) => s.society);

    if (filter === "joined") {
      query._id = { $in: userSocietyIds };
    } else if (filter === "public") {
      query.isPublic = true;
    }
    // else: show all societies (no filter)
  } else {
    query.isPublic = true;
  }

  // Category filter
  if (category) {
    query.category = category;
  }

  // Search filter
  if (search) {
    query.$text = { $search: search };
  }

  // Execute query
  const societies = await Society.find(query)
    .select(
      "name slug description avatar category memberCount isPublic createdAt owner admins members"
    )
    .populate("owner", "name avatar")
    .sort({ memberCount: -1, createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  const total = await Society.countDocuments(query);

  // Add user's role for each society
  const societiesWithRole = societies.map((s) => {
    const society = s.toObject();
    return {
      ...society,
      userRole: req.user ? getUserRole(s, req.user._id) : null,
    };
  });

  res.json({
    success: true,
    data: {
      societies: societiesWithRole,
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
 * @desc    Get society by ID or slug
 * @route   GET /api/societies/:societyId
 * @access  Public/Private
 */
const getSocietyById = asyncHandler(async (req, res) => {
  const { societyId } = req.params;

  // Find by ID or slug
  const query = societyId.match(/^[0-9a-fA-F]{24}$/)
    ? { _id: societyId }
    : { slug: societyId };

  const society = await Society.findOne(query)
    .populate("owner", "name email avatar")
    .populate("admins", "name email avatar")
    .populate("members.user", "name avatar");

  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Determine user's role and access level
  const userRole = req.user ? getUserRole(society, req.user._id) : null;
  const hasAccess = req.user && society.hasAccess(req.user._id);
  const hasPendingRequest =
    req.user && society.hasPendingRequest
      ? society.hasPendingRequest(req.user._id)
      : false;

  // For private societies without access, return limited info (so users can request to join)
  if (!society.isPublic && !hasAccess) {
    // Return basic society info without channels (for join request page)
    return res.json({
      success: true,
      data: {
        society: {
          _id: society._id,
          name: society.name,
          slug: society.slug,
          description: society.description,
          avatar: society.avatar,
          banner: society.banner,
          category: society.category,
          isPublic: society.isPublic,
          memberCount: society.memberCount,
          owner: society.owner,
          createdAt: society.createdAt,
        },
        channels: [], // Don't show channels for non-members
        userRole: null,
        hasPendingRequest,
        isPrivate: true,
        canRequestJoin: !hasPendingRequest,
      },
    });
  }

  // Get channels for this society (only for members)
  const channels = await Channel.find({
    society: society._id,
    isArchived: false,
  })
    .select("name description type permissions lastActivity messageCount")
    .sort({ isDefault: -1, name: 1 });

  res.json({
    success: true,
    data: {
      society,
      channels,
      userRole,
      hasPendingRequest,
      isPrivate: !society.isPublic,
      canRequestJoin: false,
    },
  });
});

/**
 * @desc    Update society
 * @route   PUT /api/societies/:societyId
 * @access  Private (Admin/Owner)
 */
const updateSociety = asyncHandler(async (req, res) => {
  const { name, description, category, isPublic, avatar, banner, settings } =
    req.body;

  const society = await Society.findByIdAndUpdate(
    req.params.societyId,
    {
      ...(name && { name }),
      ...(description && { description }),
      ...(category && { category }),
      ...(isPublic !== undefined && { isPublic }),
      ...(avatar !== undefined && { avatar }),
      ...(banner !== undefined && { banner }),
      ...(settings && { settings }),
    },
    { new: true, runValidators: true }
  ).populate("owner", "name email avatar");

  res.json({
    success: true,
    message: "Society updated successfully",
    data: { society },
  });
});

/**
 * @desc    Delete society
 * @route   DELETE /api/societies/:societyId
 * @access  Private (Admin/Owner)
 */
const deleteSociety = asyncHandler(async (req, res) => {
  const society = req.society;

  // Admin or owner can delete
  if (!society.isOwner(req.user._id) && !society.isAdmin(req.user._id)) {
    throw new AppError("Only the owner can delete this society", 403);
  }

  // Remove society from all users
  await User.updateMany(
    { "societies.society": society._id },
    { $pull: { societies: { society: society._id } } }
  );

  // Delete all channels and messages
  await Channel.deleteMany({ society: society._id });
  const { Message } = require("../models");
  await Message.deleteMany({ society: society._id });

  // Delete society
  await Society.findByIdAndDelete(society._id);

  res.json({
    success: true,
    message: "Society deleted successfully",
  });
});

/**
 * @desc    Join society
 * @route   POST /api/societies/:societyId/join
 * @access  Private
 */
const joinSociety = asyncHandler(async (req, res) => {
  const society = await Society.findById(req.params.societyId);

  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Check if already a member
  if (society.hasAccess(req.user._id)) {
    throw new AppError("You are already a member of this society", 400);
  }

  // Check if already has a pending request
  if (society.hasPendingRequest(req.user._id)) {
    throw new AppError(
      "You already have a pending request to join this society",
      400
    );
  }

  // Check if society is private - requires approval
  if (!society.isPublic) {
    // Add to pending requests
    await society.addPendingRequest(req.user._id, req.body.message || "");

    // Notify owner and admins
    const adminsToNotify = [society.owner, ...society.admins];
    for (const adminId of adminsToNotify) {
      await Notification.createNotification({
        recipient: adminId,
        type: "join_request",
        title: "New Join Request",
        message: `${req.user.name} has requested to join ${society.name}`,
        data: {
          society: society._id,
          sender: req.user._id,
        },
      });
    }

    // Emit socket event for real-time notification
    const io = req.app.get("io");
    if (io) {
      adminsToNotify.forEach((adminId) => {
        io.to(`user:${adminId}`).emit("new_notification", {
          type: "join_request",
          societyId: society._id,
          userId: req.user._id,
        });
      });
    }

    return res.json({
      success: true,
      message: "Your request to join has been sent. Please wait for approval.",
      pending: true,
    });
  }

  // Public society - join directly
  await society.addMember(req.user._id);

  // Add society to user's societies
  await User.findByIdAndUpdate(req.user._id, {
    $push: {
      societies: {
        society: society._id,
        role: "member",
        joinedAt: new Date(),
      },
    },
  });

  res.json({
    success: true,
    message: "Successfully joined the society",
    pending: false,
  });
});

/**
 * @desc    Leave society
 * @route   POST /api/societies/:societyId/leave
 * @access  Private
 */
const leaveSociety = asyncHandler(async (req, res) => {
  const society = await Society.findById(req.params.societyId);

  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Owner cannot leave
  if (society.isOwner(req.user._id)) {
    throw new AppError(
      "Owner cannot leave. Transfer ownership first or delete the society.",
      400
    );
  }

  // Check if user is a member
  if (!society.hasAccess(req.user._id)) {
    throw new AppError("You are not a member of this society", 400);
  }

  // Remove from society
  if (society.isAdmin(req.user._id)) {
    society.admins = society.admins.filter(
      (a) => a.toString() !== req.user._id.toString()
    );
    await society.save();
  } else {
    await society.removeMember(req.user._id);
  }

  // Remove from user's societies
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { societies: { society: society._id } },
  });

  res.json({
    success: true,
    message: "Successfully left the society",
  });
});

/**
 * @desc    Get society members
 * @route   GET /api/societies/:societyId/members
 * @access  Private (Members)
 */
const getMembers = asyncHandler(async (req, res) => {
  const society = await Society.findById(req.params.societyId)
    .populate("owner", "name email avatar lastSeen")
    .populate("admins", "name email avatar lastSeen")
    .populate("members.user", "name email avatar lastSeen")
    .populate("pendingRequests.user", "name email avatar");

  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Check if user is admin/owner to show pending requests
  const isAdminOrOwner =
    society.isOwner(req.user._id) || society.isAdmin(req.user._id);

  const pendingRequests = society.pendingRequests || [];

  const members = {
    owner: { ...society.owner.toObject(), role: "owner" },
    admins: society.admins.map((a) => ({ ...a.toObject(), role: "admin" })),
    members: society.members.map((m) => ({
      ...m.user.toObject(),
      role: "member",
      joinedAt: m.joinedAt,
    })),
    // Only show pending requests to admins/owner
    pendingRequests: isAdminOrOwner
      ? pendingRequests.map((r) => ({
          ...r.user.toObject(),
          requestedAt: r.requestedAt,
          message: r.message,
        }))
      : [],
  };

  res.json({
    success: true,
    data: {
      members,
      totalCount: society.memberCount,
      pendingCount: isAdminOrOwner ? pendingRequests.length : 0,
    },
  });
});

/**
 * @desc    Manage member (promote/demote/remove)
 * @route   PUT /api/societies/:societyId/members/:userId
 * @access  Private (Admin/Owner)
 */
const manageMember = asyncHandler(async (req, res) => {
  const { action } = req.body; // promote, demote, remove
  const { societyId, userId } = req.params;

  const society = await Society.findById(societyId);
  if (!society) {
    throw new AppError("Society not found", 404);
  }

  // Handle approve/reject actions for pending requests
  if (action === "approve" || action === "reject") {
    // Check if user has pending request
    if (!society.hasPendingRequest(userId)) {
      throw new AppError("No pending request found for this user", 404);
    }

    if (action === "approve") {
      // Remove from pending and add as member
      await society.removePendingRequest(userId);
      await society.addMember(userId);

      // Add society to user's societies
      await User.findByIdAndUpdate(userId, {
        $push: {
          societies: {
            society: society._id,
            role: "member",
            joinedAt: new Date(),
          },
        },
      });

      // Notify the user
      await Notification.createNotification({
        recipient: userId,
        type: "join_approved",
        title: "Join Request Approved",
        message: `Your request to join ${society.name} has been approved!`,
        data: { society: society._id },
      });

      // Emit socket event
      const io = req.app.get("io");
      if (io) {
        io.to(`user:${userId}`).emit("new_notification", {
          type: "join_approved",
          societyId: society._id,
        });
      }
    } else {
      // Reject - just remove from pending
      await society.removePendingRequest(userId);

      // Notify the user
      await Notification.createNotification({
        recipient: userId,
        type: "join_rejected",
        title: "Join Request Rejected",
        message: `Your request to join ${society.name} has been rejected.`,
        data: { society: society._id },
      });

      // Emit socket event
      const io = req.app.get("io");
      if (io) {
        io.to(`user:${userId}`).emit("new_notification", {
          type: "join_rejected",
          societyId: society._id,
        });
      }
    }

    return res.json({
      success: true,
      message: `Request ${action}d successfully`,
    });
  }

  // Cannot manage owner
  if (society.isOwner(userId)) {
    throw new AppError("Cannot manage the owner", 400);
  }

  // Only owner can manage admins
  if (society.isAdmin(userId) && !society.isOwner(req.user._id)) {
    throw new AppError("Only owner can manage admins", 403);
  }

  switch (action) {
    case "promote":
      await society.promoteToAdmin(userId);
      await User.findByIdAndUpdate(
        userId,
        {
          $set: { "societies.$[elem].role": "admin" },
        },
        {
          arrayFilters: [{ "elem.society": societyId }],
        }
      );
      break;
    case "demote":
      await society.demoteFromAdmin(userId);
      await User.findByIdAndUpdate(
        userId,
        {
          $set: { "societies.$[elem].role": "member" },
        },
        {
          arrayFilters: [{ "elem.society": societyId }],
        }
      );
      break;
    case "remove":
      if (society.isAdmin(userId)) {
        society.admins = society.admins.filter(
          (a) => a.toString() !== userId.toString()
        );
        await society.save();
      } else {
        await society.removeMember(userId);
      }
      await User.findByIdAndUpdate(userId, {
        $pull: { societies: { society: societyId } },
      });
      break;
    default:
      throw new AppError("Invalid action", 400);
  }

  res.json({
    success: true,
    message: `Member ${action}d successfully`,
  });
});

module.exports = {
  createSociety,
  getSocieties,
  getSocietyById,
  updateSociety,
  deleteSociety,
  joinSociety,
  leaveSociety,
  getMembers,
  manageMember,
};
