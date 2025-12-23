const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: [3, "Event title must be at least 3 characters"],
      maxlength: [200, "Event title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [200, "Location cannot exceed 200 characters"],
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
    image: {
      type: String,
      default: null,
    },
    category: {
      type: String,
      enum: ["academic", "cultural", "sports", "technical", "social", "other"],
      default: "other",
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    attendees: [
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
    attendeeCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
eventSchema.index({ society: 1 });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ isPublic: 1 });
eventSchema.index({ title: "text", description: "text" });

// Update attendee count
eventSchema.methods.updateAttendeeCount = function () {
  this.attendeeCount = this.attendees.length;
  return this.save();
};

// Check if user is an attendee
eventSchema.methods.isAttendee = function (userId) {
  return this.attendees.some((a) => {
    const attendeeId = a.user._id || a.user;
    return attendeeId.toString() === userId.toString();
  });
};

// Add attendee
eventSchema.methods.addAttendee = async function (userId) {
  if (!this.isAttendee(userId)) {
    this.attendees.push({ user: userId, joinedAt: new Date() });
    await this.updateAttendeeCount();
  }
  return this;
};

// Remove attendee
eventSchema.methods.removeAttendee = async function (userId) {
  const attendeeIndex = this.attendees.findIndex((a) => {
    const attendeeId = a.user._id || a.user;
    return attendeeId.toString() === userId.toString();
  });
  if (attendeeIndex > -1) {
    this.attendees.splice(attendeeIndex, 1);
    await this.updateAttendeeCount();
  }
  return this;
};

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;

