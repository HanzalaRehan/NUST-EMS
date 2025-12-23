const { Society } = require("../models");

/**
 * Middleware to check if user has access to a society
 * @param {string} roleRequired - Required role: 'member', 'admin', or 'owner'
 */
const requireSocietyAccess = (roleRequired = "member") => {
  return async (req, res, next) => {
    try {
      const societyId = req.params.societyId || req.body.societyId;

      if (!societyId) {
        return res.status(400).json({
          success: false,
          message: "Society ID is required.",
        });
      }

      const society = await Society.findById(societyId);

      if (!society) {
        return res.status(404).json({
          success: false,
          message: "Society not found.",
        });
      }

      const userId = req.user._id;
      const isOwner = society.isOwner(userId);
      const isAdmin = society.isAdmin(userId);
      const isMember = society.isMember(userId);

      // Determine user's role in society
      let userRole = null;
      if (isOwner) userRole = "owner";
      else if (isAdmin) userRole = "admin";
      else if (isMember) userRole = "member";

      // Check required access level
      switch (roleRequired) {
        case "owner":
          if (!isOwner) {
            return res.status(403).json({
              success: false,
              message: "Only the society owner can perform this action.",
            });
          }
          break;
        case "admin":
          if (!isOwner && !isAdmin) {
            return res.status(403).json({
              success: false,
              message: "Only admins can perform this action.",
            });
          }
          break;
        case "member":
        default:
          if (!isOwner && !isAdmin && !isMember) {
            return res.status(403).json({
              success: false,
              message: "You must be a member of this society.",
            });
          }
          break;
      }

      // Attach society and role to request
      req.society = society;
      req.userSocietyRole = userRole;
      next();
    } catch (error) {
      console.error("Society access middleware error:", error);
      return res.status(500).json({
        success: false,
        message: "Error checking society access.",
      });
    }
  };
};

/**
 * Check if society is public or user has access
 */
const checkSocietyVisibility = async (req, res, next) => {
  try {
    const societyId = req.params.societyId;

    if (!societyId) {
      return res.status(400).json({
        success: false,
        message: "Society ID is required.",
      });
    }

    const society = await Society.findById(societyId);

    if (!society) {
      return res.status(404).json({
        success: false,
        message: "Society not found.",
      });
    }

    // Allow access if society is public
    if (society.isPublic) {
      req.society = society;
      req.userSocietyRole = req.user
        ? getUserRole(society, req.user._id)
        : null;
      return next();
    }

    // For private societies, user must have access
    if (!req.user) {
      return res.status(403).json({
        success: false,
        message: "This is a private society.",
      });
    }

    const hasAccess = society.hasAccess(req.user._id);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this private society.",
      });
    }

    req.society = society;
    req.userSocietyRole = getUserRole(society, req.user._id);
    next();
  } catch (error) {
    console.error("Society visibility check error:", error);
    return res.status(500).json({
      success: false,
      message: "Error checking society access.",
    });
  }
};

// Helper to get user's role in society
const getUserRole = (society, userId) => {
  if (society.isOwner(userId)) return "owner";
  if (society.isAdmin(userId)) return "admin";
  if (society.isMember(userId)) return "member";
  return null;
};

module.exports = {
  requireSocietyAccess,
  checkSocietyVisibility,
  getUserRole,
};
