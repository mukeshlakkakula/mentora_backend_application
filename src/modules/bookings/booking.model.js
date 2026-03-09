// src/modules/bookings/booking.model.js
import mongoose from 'mongoose';

// This is a placeholder model to resolve the populate error
// Will be fully implemented in Phase 4

const bookingSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  lessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'attended'],
    default: 'confirmed'
  }
}, {
  timestamps: true
});

// Create index for faster queries
bookingSchema.index({ studentId: 1, lessonId: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;