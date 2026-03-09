// src/modules/bookings/booking.repository.js
import Booking from './booking.model.js';
import Session from '../sessions/session.model.js';
import ApiError from '../../utils/apiError.js';
import { BOOKING_STATUS } from '../../constants/index.js';

class BookingRepository {
  /**
   * Create a new booking
   */
  async create(bookingData) {
    try {
      // Check if session exists and has capacity
      const session = await Session.findById(bookingData.sessionId);
      
      if (!session) {
        throw ApiError.notFound('Session not found');
      }
      
      if (session.isFull) {
        throw ApiError.conflict('Session is full');
      }
      
      // Check for duplicate booking
      const existingBooking = await Booking.findOne({
        studentId: bookingData.studentId,
        sessionId: bookingData.sessionId,
        status: { $ne: BOOKING_STATUS.CANCELLED }
      });
      
      if (existingBooking) {
        throw ApiError.conflict('Student already booked for this session');
      }
      
      const booking = await Booking.create(bookingData);

      // Session attendee registration and accurate bookedCount updates are
      // handled via SessionRepository.registerStudent and the Session model.
      return booking;
    } catch (error) {
      if (error.name === 'ValidationError') {
        throw ApiError.badRequest(error.message);
      }
      throw error;
    }
  }

  /**
   * Find booking by ID
   */
  async findById(id) {
    const booking = await Booking.findById(id)
      .populate('studentId')
      .populate('lessonId')
      .populate('sessionId')
      .populate('parentId', 'profile.name email');
    
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    
    return booking;
  }

  /**
   * Find booking by reference
   */
  async findByReference(reference) {
    const booking = await Booking.findOne({ bookingReference: reference })
      .populate('studentId')
      .populate('lessonId')
      .populate('sessionId')
      .populate('parentId', 'profile.name email');
    
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    
    return booking;
  }

  /**
   * Find bookings by parent
   */
  async findByParent(parentId, options = {}) {
    const { page = 1, limit = 10, status, startDate, endDate } = options;
    const skip = (page - 1) * limit;
    
    const query = { parentId, isActive: true };
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.bookedAt = {};
      if (startDate) query.bookedAt.$gte = new Date(startDate);
      if (endDate) query.bookedAt.$lte = new Date(endDate);
    }
    
    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ bookedAt: -1 })
        .populate('studentId', 'name')
        .populate('lessonId', 'title')
        .populate('sessionId', 'date topic startTime'),
      Booking.countDocuments(query)
    ]);
    
    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Find bookings by student
   */
  async findByStudent(studentId, options = {}) {
    const { page = 1, limit = 10, status } = options;
    const skip = (page - 1) * limit;
    
    const query = { studentId, isActive: true };
    
    if (status) {
      query.status = status;
    }
    
    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ bookedAt: -1 })
        .populate('lessonId', 'title')
        .populate('sessionId', 'date topic startTime'),
      Booking.countDocuments(query)
    ]);
    
    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Find bookings by session
   */
  async findBySession(sessionId) {
    const bookings = await Booking.find({ 
      sessionId, 
      status: { $ne: BOOKING_STATUS.CANCELLED },
      isActive: true 
    })
    .populate('studentId', 'name')
    .populate('parentId', 'profile.name email')
    .sort('bookedAt');
    
    return bookings;
  }

  /**
   * Find upcoming bookings for a parent
   */
  async findUpcoming(parentId, limit = 10) {
    const bookings = await Booking.find({
      parentId,
      status: BOOKING_STATUS.CONFIRMED,
      isActive: true
    })
    .populate({
      path: 'sessionId',
      match: { date: { $gte: new Date() } },
      populate: { path: 'lessonId', select: 'title' }
    })
    .sort('sessionId.date')
    .limit(limit);
    
    return bookings.filter(b => b.sessionId); // Filter out past sessions
  }

  /**
   * Cancel booking
   */
  async cancel(id, userId, reason) {
    const booking = await Booking.findById(id);
    
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    
    // Update session booked count
    const session = await Session.findById(booking.sessionId);
    if (session) {
      // Remove student from attendees and recalculate bookedCount from attendees
      session.attendees = session.attendees.filter(
        a => a.studentId.toString() !== booking.studentId.toString()
      );
      session.bookedCount = session.attendees.length;
      await session.save();
    }
    
    await booking.cancel(userId, reason);
    
    return booking;
  }

  /**
   * Mark attendance
   */
  async markAttendance(id, attended) {
    const booking = await Booking.findById(id);
    
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    
    if (attended) {
      await booking.markAttended();
      
      // Update session attendance
      const session = await Session.findById(booking.sessionId);
      if (session) {
        await session.markAttendance(booking.studentId, true);
      }
    }
    
    return booking;
  }

  /**
   * Add feedback
   */
  async addFeedback(id, rating, review) {
    const booking = await Booking.findById(id);
    
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    
    if (booking.attended !== true) {
      throw ApiError.badRequest('Can only provide feedback for attended sessions');
    }
    
    await booking.addFeedback(rating, review);
    
    return booking;
  }

  /**
   * Get booking statistics
   */
  async getStats(parentId = null) {
    const stats = await Booking.getStats(parentId);
    
    const totalSpent = await Booking.aggregate([
      { 
        $match: { 
          ...(parentId && { parentId }),
          'payment.status': 'paid' 
        } 
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$payment.amount' }
        }
      }
    ]);
    
    return {
      byStatus: stats,
      totalSpent: totalSpent[0]?.total || 0
    };
  }

  /**
   * Check if student can book session
   */
  async canBook(studentId, sessionId) {
    const session = await Session.findById(sessionId);
    
    if (!session || session.isFull) {
      return false;
    }

    // Duplicate booking prevention is handled in BookingRepository.create,
    // where we check for an existing non-cancelled booking and throw a
    // conflict error. Here we only care about basic session availability.
    return true;
  }
}

export default new BookingRepository();