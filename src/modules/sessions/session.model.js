// src/modules/sessions/session.model.js
import mongoose from "mongoose";
import { SESSION_STATUS } from "../../constants/index.js";

const sessionSchema = new mongoose.Schema(
  {
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: [true, "Lesson ID is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Session title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    date: {
      type: Date,
      required: [true, "Session date is required"],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      match: [
        /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
        "Please provide valid time in HH:MM format",
      ],
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      match: [
        /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
        "Please provide valid time in HH:MM format",
      ],
    },
    duration: {
      type: Number, // in minutes
      min: [15, "Duration must be at least 15 minutes"],
      max: [480, "Duration cannot exceed 8 hours"],
    },
    topic: {
      type: String,
      required: [true, "Topic is required"],
      trim: true,
      maxlength: [200, "Topic cannot exceed 200 characters"],
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [2000, "Summary cannot exceed 2000 characters"],
    },
    meetingLink: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          return !v || /^https?:\/\/.+/.test(v);
        },
        message: "Please provide a valid URL",
      },
    },
    meetingDetails: {
      platform: {
        type: String,
        enum: ["Zoom", "Google Meet", "Microsoft Teams", "Other"],
      },
      meetingId: String,
      password: String,
      additionalInfo: String,
    },
    materials: [
      {
        name: String,
        url: String,
        type: {
          type: String,
          enum: ["pdf", "video", "link", "document", "presentation"],
        },
      },
    ],
    attendees: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
        },
        bookingId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Booking",
        },
        status: {
          type: String,
          enum: ["registered", "attended", "absent", "cancelled"],
          default: "registered",
        },
        attendedAt: Date,
        feedback: {
          rating: {
            type: Number,
            min: 1,
            max: 5,
          },
          comment: String,
          submittedAt: Date,
        },
      },
    ],
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be at least 1"],
      max: [100, "Capacity cannot exceed 100"],
    },
    bookedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    waitlistCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: Object.values(SESSION_STATUS),
      default: SESSION_STATUS.SCHEDULED,
    },
    recordings: [
      {
        title: String,
        url: String,
        duration: Number,
        uploadedAt: Date,
      },
    ],
    reminders: {
      sent24h: { type: Boolean, default: false },
      sent1h: { type: Boolean, default: false },
      sent15min: { type: Boolean, default: false },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual for checking if session is full
sessionSchema.virtual("isFull").get(function () {
  return this.bookedCount >= this.capacity;
});

// Virtual for available spots
sessionSchema.virtual("availableSpots").get(function () {
  return Math.max(0, this.capacity - this.bookedCount);
});

// Compound indexes
sessionSchema.index({ lessonId: 1, date: 1 });
sessionSchema.index({ status: 1, date: 1 });
sessionSchema.index({ "attendees.studentId": 1 });

// Pre-save middleware to calculate duration
sessionSchema.pre("save", function () {
  if (this.startTime && this.endTime) {
    const start = this.startTime.split(":");
    const end = this.endTime.split(":");
    const startMinutes = parseInt(start[0]) * 60 + parseInt(start[1]);
    const endMinutes = parseInt(end[0]) * 60 + parseInt(end[1]);
    this.duration = endMinutes - startMinutes;
  }
});

// Method to check if student is registered
sessionSchema.methods.isStudentRegistered = function (studentId) {
  return this.attendees.some(
    (a) => a.studentId.toString() === studentId.toString(),
  );
};

// Method to register student
sessionSchema.methods.registerStudent = async function (studentId, bookingId) {
  if (this.isFull) {
    throw new Error("Session is full");
  }

  this.attendees.push({
    studentId,
    bookingId,
    status: "registered",
  });

  this.bookedCount = this.attendees.length;
  await this.save();
};

// Method to mark attendance
sessionSchema.methods.markAttendance = async function (
  studentId,
  attended = true,
) {
  const attendee = this.attendees.find(
    (a) => a.studentId.toString() === studentId.toString(),
  );

  if (attendee) {
    attendee.status = attended ? "attended" : "absent";
    if (attended) {
      attendee.attendedAt = new Date();
    }
    await this.save();
  }
};

// Static method to find upcoming sessions
sessionSchema.statics.findUpcoming = function (limit = 10) {
  return this.find({
    date: { $gte: new Date() },
    status: SESSION_STATUS.SCHEDULED,
    isActive: true,
  })
    .sort("date")
    .limit(limit)
    .populate("lessonId", "title mentorId")
    .populate("attendees.studentId", "name");
};

// Static method to find sessions by date range
sessionSchema.statics.findByDateRange = function (
  startDate,
  endDate,
  mentorId = null,
) {
  const query = {
    date: { $gte: startDate, $lte: endDate },
    isActive: true,
  };

  if (mentorId) {
    query.createdBy = mentorId;
  }

  return this.find(query).sort("date").populate("lessonId", "title");
};

const Session = mongoose.model("Session", sessionSchema);

export default Session;
