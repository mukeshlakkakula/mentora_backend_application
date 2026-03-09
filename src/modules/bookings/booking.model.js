// src/modules/bookings/booking.model.js
import mongoose from "mongoose";
import { BOOKING_STATUS } from "../../constants/index.js";

function generateBookingReference() {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");

  return `BOK${year}${month}${day}${random}`;
}

const bookingSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student ID is required"],
      index: true,
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: [true, "Lesson ID is required"],
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: [true, "Session ID is required"],
      index: true,
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Parent ID is required"],
      index: true,
    },
    bookingReference: {
      type: String,
      unique: true,
      required: true,
      default: generateBookingReference,
    },
    status: {
      type: String,
      enum: Object.values(BOOKING_STATUS),
      default: BOOKING_STATUS.CONFIRMED,
    },
    payment: {
      amount: {
        type: Number,
        required: true,
        min: 0,
      },
      currency: {
        type: String,
        default: "USD",
      },
      status: {
        type: String,
        enum: ["pending", "paid", "refunded", "failed"],
        default: "pending",
      },
      method: {
        type: String,
        enum: ["credit_card", "debit_card", "paypal", "wallet", "free"],
      },
      transactionId: String,
      paidAt: Date,
      refundedAt: Date,
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    cancellationReason: String,
    attended: {
      type: Boolean,
      default: false,
    },
    attendedAt: Date,
    feedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      review: {
        type: String,
        maxlength: 500,
      },
      submittedAt: Date,
    },
    reminders: {
      sent24h: { type: Boolean, default: false },
      sent1h: { type: Boolean, default: false },
    },
    notes: {
      type: String,
      maxlength: 500,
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

// Compound indexes for common queries
bookingSchema.index({ parentId: 1, status: 1, bookedAt: -1 });
bookingSchema.index({ studentId: 1, status: 1 });
bookingSchema.index({ sessionId: 1, status: 1 });

// Virtual for booking details
bookingSchema.virtual("details").get(function () {
  return {
    reference: this.bookingReference,
    status: this.status,
    bookedAt: this.bookedAt,
    attended: this.attended,
  };
});

// Method to cancel booking
bookingSchema.methods.cancel = async function (userId, reason) {
  this.status = BOOKING_STATUS.CANCELLED;
  this.cancelledAt = new Date();
  this.cancelledBy = userId;
  this.cancellationReason = reason;
  this.isActive = false;
  await this.save();
};

// Method to mark attendance
bookingSchema.methods.markAttended = async function () {
  this.attended = true;
  this.attendedAt = new Date();
  this.status = BOOKING_STATUS.ATTENDED;
  await this.save();
};

// Method to add feedback
bookingSchema.methods.addFeedback = async function (rating, review) {
  this.feedback = {
    rating,
    review,
    submittedAt: new Date(),
  };
  await this.save();
};

// Static method to find bookings by date range
bookingSchema.statics.findByDateRange = function (
  startDate,
  endDate,
  parentId = null,
) {
  const query = {
    bookedAt: { $gte: startDate, $lte: endDate },
    isActive: true,
  };

  if (parentId) {
    query.parentId = parentId;
  }

  return this.find(query)
    .populate("studentId", "name")
    .populate("lessonId", "title")
    .populate("sessionId", "date topic")
    .sort("-bookedAt");
};

// Static method to get booking statistics
bookingSchema.statics.getStats = async function (parentId = null) {
  const match = parentId ? { parentId } : {};

  const stats = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalAmount: { $sum: "$payment.amount" },
      },
    },
  ]);

  return stats;
};

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
