const { Channel } = require("../models");

/**
 * Middleware to check channel access permissions
 * Supports guest access for default channels in public societies
 */
const requireChannelAccess = (action = "view") => {
  return async (req, res, next) => {
    try {
      const channelId = req.params.channelId || req.body.channelId;

      if (!channelId) {
        return res.status(400).json({
          success: false,
          message: "Channel ID is required.",
        });
      }

      const channel = await Channel.findById(channelId)
        .populate("society")
        .select("+allowedMembers"); // Explicitly select allowedMembers

      if (!channel) {
        return res.status(404).json({
          success: false,
          message: "Channel not found.",
        });
      }

      if (channel.isArchived) {
        return res.status(403).json({
          success: false,
          message: "This channel is archived.",
        });
      }

      const society = channel.society;
      const userId = req.user?._id;

      // Determine user's role
      let userRole = null;
      if (userId) {
        if (society.isOwner(userId)) userRole = "owner";
        else if (society.isAdmin(userId)) userRole = "admin";
        else if (society.isMember(userId)) userRole = "member";
      }

      // Check permissions based on action
      switch (action) {
        case "send":
          // Sending always requires authentication and membership
          if (!req.user) {
            return res.status(401).json({
              success: false,
              message: "Authentication required to send messages.",
            });
          }
          if (!userRole) {
            return res.status(403).json({
              success: false,
              message: "You must be a member to send messages.",
            });
          }
          // For non-default channels, check if member has access
          if (!channel.isDefault && userRole === "member") {
            if (!channel.hasAccess(userId)) {
              return res.status(403).json({
                success: false,
                message: "You need to request access to this channel first.",
                requiresAccess: true,
              });
            }
          }
          if (!channel.canUserSend(userRole)) {
            return res.status(403).json({
              success: false,
              message:
                "You do not have permission to send messages in this channel.",
            });
          }
          break;
        case "view":
        default:
          // For PRIVATE societies, ALL channels require membership
          if (!society.isPublic && !userRole) {
            return res.status(403).json({
              success: false,
              message: "You must join this private society to view channels.",
              requiresMembership: true,
            });
          }

          // For PUBLIC societies, only default channels are accessible to non-members
          if (society.isPublic && !userRole && !channel.isDefault) {
            return res.status(403).json({
              success: false,
              message: "Join the society to access this channel.",
              requiresMembership: true,
            });
          }

          // For non-default channels, members need explicit access
          if (!channel.isDefault && userRole === "member") {
            if (!channel.hasAccess(userId)) {
              return res.status(403).json({
                success: false,
                message: "You do not have access to this channel.",
                requiresAccess: true,
                hasPendingRequest: channel.hasPendingRequest(userId),
              });
            }
          }

          // Final permission check
          if (userRole && !channel.canUserView(userRole, society.isPublic)) {
            return res.status(403).json({
              success: false,
              message: "You do not have permission to view this channel.",
            });
          }
          break;
      }

      req.channel = channel;
      req.society = society;
      req.userSocietyRole = userRole;
      next();
    } catch (error) {
      console.error("Channel access middleware error:", error);
      return res.status(500).json({
        success: false,
        message: "Error checking channel access.",
      });
    }
  };
};

module.exports = {
  requireChannelAccess,
};
