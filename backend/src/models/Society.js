const mongoose = require("mongoose");

const societySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Society name is required"],
      trim: true,
      minlength: [3, "Society name must be at least 3 characters"],
      maxlength: [100, "Society name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    avatar: {
      type: String,
      default: null,
    },
    banner: {
      type: String,
      default: null,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    category: {
      type: String,
      enum: ["academic", "cultural", "sports", "technical", "social", "other"],
      default: "other",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    memberCount: {
      type: Number,
      default: 0,
    },
    settings: {
      allowMemberInvites: {
        type: Boolean,
        default: false,
      },
      requireApproval: {
        type: Boolean,
        default: false,
      },
    },
    // Pending join requests
    pendingRequests: [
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
societySchema.index({ name: "text", description: "text" });
societySchema.index({ slug: 1 });
societySchema.index({ owner: 1 });
societySchema.index({ "members.user": 1 });
societySchema.index({ isPublic: 1 });

// Virtual for channels
societySchema.virtual("channels", {
  ref: "Channel",
  localField: "_id",
  foreignField: "society",
});

// Generate slug from name before saving
societySchema.pre("save", function (next) {
  if (this.isModified("name") || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  next();
});

// Update member count
societySchema.methods.updateMemberCount = function () {
  this.memberCount = this.members.length + this.admins.length + 1; // +1 for owner
  return this.save();
};

// Check if user is a member
societySchema.methods.isMember = function (userId) {
  return this.members.some((m) => {
    const memberId = m.user._id || m.user;
    return memberId.toString() === userId.toString();
  });
};

// Check if user is an admin
societySchema.methods.isAdmin = function (userId) {
  return this.admins.some((a) => {
    const adminId = a._id || a;
    return adminId.toString() === userId.toString();
  });
};

// Check if user is the owner
societySchema.methods.isOwner = function (userId) {
  const ownerId = this.owner._id || this.owner;
  return ownerId.toString() === userId.toString();
};

// Check if user has admin privileges (owner or admin)
societySchema.methods.hasAdminPrivileges = function (userId) {
  return this.isOwner(userId) || this.isAdmin(userId);
};

// Check if user has any access (owner, admin, or member)
societySchema.methods.hasAccess = function (userId) {
  return this.isOwner(userId) || this.isAdmin(userId) || this.isMember(userId);
};

// Check if user has pending request
societySchema.methods.hasPendingRequest = function (userId) {
  if (!this.pendingRequests || this.pendingRequests.length === 0) {
    return false;
  }
  return this.pendingRequests.some((r) => {
    const reqUserId = r.user._id || r.user;
    return reqUserId.toString() === userId.toString();
  });
};

// Add pending request
societySchema.methods.addPendingRequest = async function (
  userId,
  message = ""
) {
  if (!this.pendingRequests) {
    this.pendingRequests = [];
  }
  if (!this.hasPendingRequest(userId) && !this.hasAccess(userId)) {
    this.pendingRequests.push({
      user: userId,
      requestedAt: new Date(),
      message,
    });
    await this.save();
  }
  return this;
};

// Remove pending request
societySchema.methods.removePendingRequest = async function (userId) {
  if (!this.pendingRequests) {
    this.pendingRequests = [];
    return this;
  }
  this.pendingRequests = this.pendingRequests.filter((r) => {
    const reqUserId = r.user._id || r.user;
    return reqUserId.toString() !== userId.toString();
  });
  await this.save();
  return this;
};

// Add member
societySchema.methods.addMember = async function (userId) {
  if (
    !this.isMember(userId) &&
    !this.isAdmin(userId) &&
    !this.isOwner(userId)
  ) {
    this.members.push({ user: userId, joinedAt: new Date() });
    await this.updateMemberCount();
  }
  return this;
};

// Remove member
societySchema.methods.removeMember = async function (userId) {
  const memberIndex = this.members.findIndex((m) => {
    const memberId = m.user._id || m.user;
    return memberId.toString() === userId.toString();
  });
  if (memberIndex > -1) {
    this.members.splice(memberIndex, 1);
    await this.updateMemberCount();
  }
  return this;
};

// Promote to admin
societySchema.methods.promoteToAdmin = async function (userId) {
  if (this.isMember(userId)) {
    await this.removeMember(userId);
    this.admins.push(userId);
    await this.updateMemberCount();
  }
  return this;
};

// Demote from admin
societySchema.methods.demoteFromAdmin = async function (userId) {
  const adminIndex = this.admins.findIndex(
    (a) => a.toString() === userId.toString()
  );
  if (adminIndex > -1) {
    this.admins.splice(adminIndex, 1);
    await this.addMember(userId);
  }
  return this;
};

const Society = mongoose.model("Society", societySchema);

module.exports = Society;
