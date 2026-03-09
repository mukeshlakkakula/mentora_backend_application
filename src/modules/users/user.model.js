// src/modules/users/user.model.js
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { USER_ROLES } from "../../constants/index.js";
import { BCRYPT_ROUNDS } from "../../config/environment.js";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // Don't return password by default in queries
    },
    role: {
      type: String,
      enum: {
        values: [USER_ROLES.PARENT, USER_ROLES.MENTOR],
        message: "Role must be either parent or mentor",
      },
      required: [true, "Role is required"],
    },
    profile: {
      name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        minlength: [2, "Name must be at least 2 characters"],
        maxlength: [50, "Name cannot exceed 50 characters"],
      },
      phone: {
        type: String,
        trim: true,
        match: [
          /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/,
          "Please provide a valid phone number",
        ],
      },
      bio: {
        type: String,
        maxlength: [500, "Bio cannot exceed 500 characters"],
      },
      avatar: {
        type: String,
        default: "default-avatar.png",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    passwordChangedAt: {
      type: Date,
    },
    passwordResetToken: String,
    passwordResetExpires: Date,
    refreshToken: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true, // Automatically add createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual populate for students (if user is parent)
// userSchema.virtual("students", {
//   ref: "Student",
//   foreignField: "parentId",
//   localField: "_id",
//   justOne: false,
// });

// Virtual populate for lessons (if user is mentor)
// userSchema.virtual("lessons", {
//   ref: "Lesson",
//   foreignField: "mentorId",
//   localField: "_id",
//   justOne: false,
// });

// Hash password before saving
userSchema.pre("save", async function () {
  // Only hash if password is modified
  if (!this.isModified("password")) return;

  try {
    // Generate salt and hash password
    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    this.password = await bcrypt.hash(this.password, salt);

    // Update passwordChangedAt field
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1 second to ensure token is created after password change
  } catch (error) {
    throw error;
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Check if password was changed after JWT issued
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(
      this.passwordChangedAt.getTime() / 1000,
      10,
    );
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Create indexes for better query performance
// userSchema.index({ email: 1 });

userSchema.index({ role: 1 });
userSchema.index({ "profile.name": "text" }); // Text index for search

const User = mongoose.model("User", userSchema);

export default User;
