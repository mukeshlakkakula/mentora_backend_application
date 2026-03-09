// src/modules/lessons/lesson.model.js
import mongoose from "mongoose";
import { LESSON_STATUS } from "../../constants/index.js";

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Lesson description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Mentor ID is required"],
      index: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "Math",
          "Science",
          "Language",
          "Arts",
          "Music",
          "Sports",
          "Technology",
          "Other",
        ],
        message: "{VALUE} is not a valid category",
      },
    },
    level: {
      type: String,
      enum: {
        values: ["Beginner", "Intermediate", "Advanced", "All Levels"],
        message: "{VALUE} is not a valid level",
      },
      default: "All Levels",
    },
    duration: {
      type: Number, // in minutes
      required: [true, "Duration is required"],
      min: [15, "Duration must be at least 15 minutes"],
      max: [480, "Duration cannot exceed 8 hours"],
    },
    price: {
      type: Number,
      min: [0, "Price cannot be negative"],
      default: 0,
    },
    currency: {
      type: String,
      default: "USD",
      enum: ["USD", "EUR", "GBP", "INR"],
    },
    maxStudents: {
      type: Number,
      required: [true, "Maximum students is required"],
      min: [1, "At least 1 student is required"],
      max: [100, "Cannot exceed 100 students"],
    },
    prerequisites: [
      {
        type: String,
        trim: true,
      },
    ],
    learningObjectives: [
      {
        type: String,
        trim: true,
      },
    ],
    materials: [
      {
        name: String,
        url: String,
        type: {
          type: String,
          enum: ["pdf", "video", "link", "document"],
        },
      },
    ],
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: Object.values(LESSON_STATUS),
      default: LESSON_STATUS.DRAFT,
    },
    coverImage: {
      type: String,
      default: "default-lesson.jpg",
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    totalBookings: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    publishedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual populate for sessions
lessonSchema.virtual("sessions", {
  ref: "Session",
  foreignField: "lessonId",
  localField: "_id",
});

// Virtual populate for reviews/ratings
lessonSchema.virtual("reviews", {
  ref: "Review",
  foreignField: "lessonId",
  localField: "_id",
});

// Compound indexes
lessonSchema.index({ mentorId: 1, status: 1 });
lessonSchema.index({ category: 1, level: 1 });
lessonSchema.index({ price: 1 });

// Text index for search
lessonSchema.index({
  title: "text",
  description: "text",
  tags: "text",
  learningObjectives: "text",
});

// Pre-save middleware
lessonSchema.pre("save", function (next) {
  if (
    this.isModified("status") &&
    this.status === "published" &&
    !this.publishedAt
  ) {
    this.publishedAt = new Date();
  }

  if (typeof next === "function") {
    next();
  }
});

// Method to check if mentor owns lesson
lessonSchema.methods.isOwnedByMentor = function (mentorId) {
  const lessonMentorIdStr = (this.mentorId._id || this.mentorId).toString();
  const mentorIdStr = (mentorId._id || mentorId).toString();

  return lessonMentorIdStr === mentorIdStr;
};

// Static method to find lessons by mentor
lessonSchema.statics.findByMentor = function (mentorId, options = {}) {
  const { page = 1, limit = 10, status, includeInactive = false } = options;
  const skip = (page - 1) * limit;

  const query = { mentorId };

  if (status) {
    query.status = status;
  }

  if (!includeInactive) {
    query.isActive = true;
  }

  // Note: we intentionally do not populate "sessions" here because
  // the Session model is not yet registered. This avoids runtime
  // MissingSchemaError while still returning mentor lessons.
  return this.find(query).skip(skip).limit(limit).sort("-createdAt");
};

// Static method to find published lessons
lessonSchema.statics.findPublished = function (options = {}) {
  const {
    page = 1,
    limit = 10,
    category,
    level,
    minPrice,
    maxPrice,
    search,
  } = options;
  const skip = (page - 1) * limit;

  const query = {
    status: LESSON_STATUS.PUBLISHED,
    isActive: true,
  };

  if (category) query.category = category;
  if (level) query.level = level;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = minPrice;
    if (maxPrice) query.price.$lte = maxPrice;
  }
  if (search) {
    query.$text = { $search: search };
  }

  return this.find(query)
    .skip(skip)
    .limit(limit)
    .sort("-rating -totalBookings");
};

const Lesson = mongoose.model("Lesson", lessonSchema);

export default Lesson;
