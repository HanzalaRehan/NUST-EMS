const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Channel",
      required: true,
    },
    society: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Society",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderRole: {
      type: String,
      enum: ["member", "admin", "owner"],
      required: true,
    },
    type: {
      type: String,
      enum: ["text", "announcement", "system"],
      default: "text",
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    reactions: [
      {
        emoji: String,
        users: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
        ],
      },
    ],
    readBy: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for efficient queries
messageSchema.index({ channel: 1, createdAt: -1 });
messageSchema.index({ society: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ channel: 1, isDeleted: 1, createdAt: -1 });

// Virtual for time ago
messageSchema.virtual("timeAgo").get(function () {
  const now = new Date();
  const diff = now - this.createdAt;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
});

// Soft delete a message
messageSchema.methods.softDelete = function (deletedByUserId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedByUserId;
  this.content = "[Message deleted]";
  return this.save();
};

// Edit message
messageSchema.methods.edit = function (newContent) {
  this.content = newContent;
  this.isEdited = true;
  this.editedAt = new Date();
  return this.save();
};

// Add reaction
messageSchema.methods.addReaction = function (emoji, userId) {
  const existingReaction = this.reactions.find((r) => r.emoji === emoji);

  if (existingReaction) {
    if (!existingReaction.users.includes(userId)) {
      existingReaction.users.push(userId);
    }
  } else {
    this.reactions.push({ emoji, users: [userId] });
  }

  return this.save();
};

// Remove reaction
messageSchema.methods.removeReaction = function (emoji, userId) {
  const reactionIndex = this.reactions.findIndex((r) => r.emoji === emoji);

  if (reactionIndex > -1) {
    const userIndex = this.reactions[reactionIndex].users.indexOf(userId);
    if (userIndex > -1) {
      this.reactions[reactionIndex].users.splice(userIndex, 1);
    }

    // Remove reaction if no users left
    if (this.reactions[reactionIndex].users.length === 0) {
      this.reactions.splice(reactionIndex, 1);
    }
  }

  return this.save();
};

// Mark as read by user
messageSchema.methods.markAsRead = function (userId) {
  const alreadyRead = this.readBy.some(
    (r) => r.user.toString() === userId.toString()
  );

  if (!alreadyRead) {
    this.readBy.push({ user: userId, readAt: new Date() });
  }

  return this.save();
};

// Static method to get messages for a channel
messageSchema.statics.getChannelMessages = function (
  channelId,
  page = 1,
  limit = 50
) {
  return this.find({ channel: channelId, isDeleted: false })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate("sender", "name avatar")
    .populate("replyTo", "content sender")
    .lean();
};

// Static method to create a system message
messageSchema.statics.createSystemMessage = function (
  channelId,
  societyId,
  content
) {
  return this.create({
    content,
    channel: channelId,
    society: societyId,
    sender: null,
    senderRole: "system",
    type: "system",
  });
};

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
