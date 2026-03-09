// src/modules/students/student.model.js
import mongoose from "mongoose";
import logger from "../../utils/logger.js";

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Parent ID is required"],
      index: true,
    },
    grade: {
      type: String,
      trim: true,
      enum: {
        values: [
          "Kindergarten",
          "1st",
          "2nd",
          "3rd",
          "4th",
          "5th",
          "6th",
          "7th",
          "8th",
          "9th",
          "10th",
          "11th",
          "12th",
          "College",
          "Other",
        ],
        message: "{VALUE} is not a valid grade",
      },
    },
    age: {
      type: Number,
      min: [3, "Age must be at least 3"],
      max: [100, "Age cannot exceed 100"],
    },
    dateOfBirth: {
      type: Date,
    },
    school: {
      type: String,
      trim: true,
      maxlength: [100, "School name cannot exceed 100 characters"],
    },
    interests: [
      {
        type: String,
        trim: true,
      },
    ],
    learningGoals: {
      type: String,
      maxlength: [500, "Learning goals cannot exceed 500 characters"],
    },
    specialNeeds: {
      type: String,
      maxlength: [
        500,
        "Special needs description cannot exceed 500 characters",
      ],
    },
    emergencyContact: {
      name: {
        type: String,
        trim: true,
      },
      relationship: {
        type: String,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
        match: [
          /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/,
          "Please provide a valid phone number",
        ],
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    notes: {
      type: String,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual populate for bookings - with safe check
studentSchema.virtual("bookings", {
  ref: "Booking",
  foreignField: "studentId",
  localField: "_id",
  options: {
    /* options */
  },
});

// Virtual populate for sessions attended
studentSchema.virtual("attendedSessions", {
  ref: "Session",
  foreignField: "attendees.studentId",
  localField: "_id",
});

// Compound index for parent's students
studentSchema.index({ parentId: 1, name: 1 });
studentSchema.index({ parentId: 1, isActive: 1 });

// Text index for search
studentSchema.index({
  name: "text",
  school: "text",
  "emergencyContact.name": "text",
});

// Pre-save middleware to calculate age from DOB if provided
studentSchema.pre("save", function () {
  if (this.dateOfBirth && !this.age) {
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    this.age = age;
  }
});

// Method to check if student belongs to parent - FIXED with proper comparison
studentSchema.methods.belongsToParent = function (parentId) {
  // Convert both to strings for reliable comparison, handling populated parentId
  const studentParentIdStr = (this.parentId._id || this.parentId).toString();
  const parentIdStr = (parentId._id || parentId).toString();

  logger.debug("Ownership check:", {
    studentParentId: studentParentIdStr,
    providedParentId: parentIdStr,
    match: studentParentIdStr === parentIdStr,
  });

  return studentParentIdStr === parentIdStr;
};

// Static method to find students by parent - WITHOUT populate to avoid errors
studentSchema.statics.findByParent = function (parentId, options = {}) {
  const { page = 1, limit = 10, includeInactive = false } = options;
  const skip = (page - 1) * limit;

  const query = { parentId };
  if (!includeInactive) {
    query.isActive = true;
  }

  return this.find(query).skip(skip).limit(limit).sort("-createdAt");
  // Removed .populate('bookings') to avoid error
};

const Student = mongoose.model("Student", studentSchema);

export default Student;
