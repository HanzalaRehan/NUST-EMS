const mongoose = require("mongoose");
const config = require("../config");

const channelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Channel name is required"],
      trim: true,
      minlength: [2, "Channel name must be at least 2 characters"],
      maxlength: [50, "Channel name cannot exceed 50 characters"],
    },
    description: {
      type: String,
      maxlength: [200, "Description cannot exceed 200 characters"],
      default: "",
    },
    type: {
      type: String,
      enum: Object.values(config.channelTypes),
      default: config.channelTypes.GENERAL,
    },
    society: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Society",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    permissions: {
      // Who can view the channel
      canView: {
        type: String,
        enum: ["all", "members", "admins"],
        default: "members",
      },
      // Who can send messages
      canSend: {
        type: String,
        enum: ["all", "members", "admins"],
        default: "members",
      },
    },
    // Members who have been granted access to this channel (for non-default channels)
    allowedMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // Pending access requests for this channel
    accessRequests: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        requestedAt: {
          type: Date,
          default: Date.now,
        },
        message: {
          type: String,
          maxlength: 200,
        },
      },
    ],
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    lastActivity: {
      type: Date,
      default: Date.now,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
channelSchema.index({ society: 1, name: 1 }, { unique: true });
channelSchema.index({ society: 1, type: 1 });
channelSchema.index({ society: 1, isDefault: 1 });

// Virtual for messages
channelSchema.virtual("messages", {
  ref: "Message",
  localField: "_id",
  foreignField: "channel",
});

// Check if channel is announcement type
channelSchema.methods.isAnnouncement = function () {
  return this.type === config.channelTypes.ANNOUNCEMENT;
};

// Check if user can send message
channelSchema.methods.canUserSend = function (userRole) {
  if (this.isAnnouncement()) {
    return userRole === "admin" || userRole === "owner";
  }

  switch (this.permissions.canSend) {
    case "all":
      return true;
    case "members":
      return ["member", "admin", "owner"].includes(userRole);
    case "admins":
      return ["admin", "owner"].includes(userRole);
    default:
      return false;
  }
};

// Check if user can view channel
channelSchema.methods.canUserView = function (userRole, isPublicSociety) {
  // Default channels (general, announcements) are viewable by everyone in public societies
  if (this.isDefault && isPublicSociety) {
    return true;
  }

  // Admins and owners can always view
  if (["admin", "owner"].includes(userRole)) {
    return true;
  }

  // For members, assume access has already been checked in middleware
  // This method only checks permission levels, not individual access
  if (userRole === "member") {
    return true; // Access is checked separately in middleware
  }

  switch (this.permissions.canView) {
    case "all":
      return isPublicSociety || userRole !== null;
    case "members":
      return ["member", "admin", "owner"].includes(userRole);
    case "admins":
      return ["admin", "owner"].includes(userRole);
    default:
      return false;
  }
};

// Check if user has access to this channel
channelSchema.methods.hasAccess = function (userId) {
  if (!userId) return false;
  if (this.isDefault) return true; // Default channels are accessible to all members
  if (!this.allowedMembers || this.allowedMembers.length === 0) return false;

  return this.allowedMembers.some(
    (memberId) => memberId.toString() === userId.toString()
  );
};

// Check if user has pending access request
channelSchema.methods.hasPendingRequest = function (userId) {
  if (!userId) return false;
  if (!this.accessRequests || this.accessRequests.length === 0) return false;
  return this.accessRequests.some(
    (r) => (r.user._id || r.user).toString() === userId.toString()
  );
};

// Add access request
channelSchema.methods.addAccessRequest = async function (userId, message = "") {
  if (this.hasPendingRequest(userId)) {
    throw new Error("You already have a pending request for this channel");
  }
  if (this.hasAccess(userId)) {
    throw new Error("You already have access to this channel");
  }
  this.accessRequests.push({
    user: userId,
    requestedAt: new Date(),
    message,
  });
  return this.save();
};

// Remove access request
channelSchema.methods.removeAccessRequest = function (userId) {
  this.accessRequests = this.accessRequests.filter(
    (r) => (r.user._id || r.user).toString() !== userId.toString()
  );
  return this.save();
};

// Grant access to user
channelSchema.methods.grantAccess = async function (userId) {
  const mongoose = require("mongoose");
  const userObjectId = new mongoose.Types.ObjectId(userId);

  await this.removeAccessRequest(userId);
  if (!this.hasAccess(userId)) {
    this.allowedMembers.push(userObjectId);
  }
  return this.save();
};

// Revoke access from user
channelSchema.methods.revokeAccess = function (userId) {
  this.allowedMembers = this.allowedMembers.filter(
    (memberId) => memberId.toString() !== userId.toString()
  );
  return this.save();
};

// Update last activity
channelSchema.methods.updateActivity = function () {
  this.lastActivity = new Date();
  return this.save();
};

// Increment message count
channelSchema.methods.incrementMessageCount = function () {
  this.messageCount += 1;
  this.lastActivity = new Date();
  return this.save();
};

// Static method to create default channels for a society
channelSchema.statics.createDefaultChannels = async function (
  societyId,
  userId
) {
  const defaultChannels = [
    {
      name: "announcements",
      description: "Official announcements from society admins",
      type: config.channelTypes.ANNOUNCEMENT,
      society: societyId,
      createdBy: userId,
      isDefault: true,
      permissions: {
        canView: "all", // Everyone can view default channels
        canSend: "admins",
      },
    },
    {
      name: "general",
      description: "General discussion for all members",
      type: config.channelTypes.GENERAL,
      society: societyId,
      createdBy: userId,
      isDefault: true,
      permissions: {
        canView: "all", // Everyone can view default channels
        canSend: "members",
      },
    },
  ];

  return await this.insertMany(defaultChannels);
};

const Channel = mongoose.model("Channel", channelSchema);

module.exports = Channel;
