// src/modules/students/student.model.js
import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Parent ID is required'],
    index: true
  },
  grade: {
    type: String,
    trim: true
  },
  age: {
    type: Number,
    min: [0, 'Age cannot be negative'],
    max: [100, 'Age cannot exceed 100']
  },
  school: {
    type: String,
    trim: true
  },
  subjects: [{
    type: String,
    trim: true
  }],
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual populate for bookings
studentSchema.virtual('bookings', {
  ref: 'Booking',
  foreignField: 'studentId',
  localField: '_id',
  justOne: false
});

// Index for better query performance
studentSchema.index({ parentId: 1, name: 1 });
studentSchema.index({ school: 1 });

const Student = mongoose.model('Student', studentSchema);

export default Student;