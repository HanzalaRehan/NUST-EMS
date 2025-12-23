const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "new_message",
        "announcement",
        "mention",
        "society_invite",
        "join_request",
        "join_approved",
        "join_rejected",
        "role_change",
        "member_joined",
        "member_left",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 100,
    },
    message: {
      type: String,
      required: true,
      maxlength: 300,
    },
    data: {
      society: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Society",
      },
      channel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Channel",
      },
      message: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Message",
      },
      sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });

// Mark as read
notificationSchema.methods.markAsRead = function () {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Static method to create notification
notificationSchema.statics.createNotification = async function ({
  recipient,
  type,
  title,
  message,
  data,
}) {
  return this.create({
    recipient,
    type,
    title,
    message,
    data,
  });
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = function (userId) {
  return this.countDocuments({ recipient: userId, isRead: false });
};

// Static method to mark all as read
notificationSchema.statics.markAllAsRead = function (userId) {
  return this.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
