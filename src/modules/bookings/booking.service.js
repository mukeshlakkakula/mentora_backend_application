// src/modules/bookings/booking.service.js
import bookingRepository from './booking.repository.js';
import sessionRepository from '../sessions/session.repository.js';
import studentRepository from '../students/student.repository.js';
import lessonRepository from '../lessons/lesson.repository.js';
import ApiError from '../../utils/apiError.js';
import { BOOKING_STATUS } from '../../constants/index.js';

class BookingService {
  /**
   * Create a new booking
   */
  async createBooking(parentId, bookingData) {
    // Verify student belongs to parent
    const ownsStudent = await studentRepository.verifyOwnership(
      bookingData.studentId, 
      parentId
    );
    
    if (!ownsStudent) {
      throw ApiError.forbidden('Student does not belong to you');
    }
    
    // Check if student can book
    const canBook = await bookingRepository.canBook(
      bookingData.studentId,
      bookingData.sessionId
    );
    
    if (!canBook) {
      throw ApiError.conflict('Cannot book this session');
    }
    
    // Get lesson price
    const session = await sessionRepository.findById(bookingData.sessionId);
    const lesson = await lessonRepository.findById(session.lessonId._id || session.lessonId);
    
    // Create booking with parent ID
    const bookingWithParent = {
      ...bookingData,
      parentId,
      payment: {
        ...bookingData.payment,
        amount: lesson.price
      }
    };
    
    const booking = await bookingRepository.create(bookingWithParent);
    
    // Register student in session
    await sessionRepository.registerStudent(
      bookingData.sessionId,
      bookingData.studentId,
      booking._id
    );
    
    // Increment lesson booking count
    await lessonRepository.updateStats(bookingData.lessonId);
    
    return booking;
  }

  /**
   * Get booking by ID
   */
  async getBookingById(bookingId, userId, userRole) {
    const booking = await bookingRepository.findById(bookingId);
    
    // Check permissions
    if (userRole === 'parent' && booking.parentId.toString() !== userId.toString()) {
      throw ApiError.forbidden('You do not have permission to view this booking');
    }
    
    return booking;
  }

  /**
   * Get booking by reference
   */
  async getBookingByReference(reference, userId, userRole) {
    const booking = await bookingRepository.findByReference(reference);
    
    // Check permissions
    if (userRole === 'parent') {
      const bookingParentIdStr = (booking.parentId._id || booking.parentId).toString();
      const userIdStr = (userId._id || userId).toString();

      if (bookingParentIdStr !== userIdStr) {
        throw ApiError.forbidden('You do not have permission to view this booking');
      }
    }
    
    return booking;
  }

  /**
   * Get parent bookings
   */
  async getParentBookings(parentId, queryParams) {
    const result = await bookingRepository.findByParent(parentId, queryParams);
    return result;
  }

  /**
   * Get student bookings
   */
  async getStudentBookings(studentId, parentId, queryParams) {
    // Verify student belongs to parent
    const ownsStudent = await studentRepository.verifyOwnership(studentId, parentId);
    
    if (!ownsStudent) {
      throw ApiError.forbidden('Student does not belong to you');
    }
    
    const result = await bookingRepository.findByStudent(studentId, queryParams);
    return result;
  }

  /**
   * Get session bookings (mentor only)
   */
  async getSessionBookings(sessionId, mentorId) {
    // Verify mentor owns the session. We avoid using the repository method here
    // to keep this check lightweight and to ensure we compare raw IDs.
    const session = await sessionRepository.findById(sessionId);

    const sessionMentorIdStr = (session.createdBy._id || session.createdBy).toString();
    const mentorIdStr = (mentorId._id || mentorId).toString();

    if (sessionMentorIdStr !== mentorIdStr) {
      throw ApiError.forbidden('You do not have permission to view bookings for this session');
    }

    const bookings = await bookingRepository.findBySession(sessionId);
    return bookings;
  }

  /**
   * Get upcoming bookings for parent
   */
  async getUpcomingBookings(parentId) {
    const bookings = await bookingRepository.findUpcoming(parentId);
    return bookings;
  }

  /**
   * Cancel booking
   */
  async cancelBooking(bookingId, userId, userRole, reason) {
    const booking = await bookingRepository.findById(bookingId);
    
    // Check permissions
    if (userRole === 'parent') {
      const bookingParentIdStr = (booking.parentId._id || booking.parentId).toString();
      const userIdStr = (userId._id || userId).toString();

      if (bookingParentIdStr !== userIdStr) {
        throw ApiError.forbidden('You do not have permission to cancel this booking');
      }
    }
    
    // Check if session is in the past
    const session = await sessionRepository.findById(booking.sessionId._id || booking.sessionId);
    const sessionDate = new Date(session.date);
    
    if (sessionDate < new Date()) {
      throw ApiError.badRequest('Cannot cancel past sessions');
    }
    
    const cancelledBooking = await bookingRepository.cancel(bookingId, userId, reason);
    return cancelledBooking;
  }

  /**
   * Mark attendance (mentor only)
   */
  async markAttendance(bookingId, mentorId, attended) {
    const booking = await bookingRepository.findById(bookingId);
    
    // Verify mentor owns the session
    const session = await sessionRepository.findById(booking.sessionId._id || booking.sessionId);
    const sessionMentorIdStr = (session.createdBy._id || session.createdBy).toString();
    const mentorIdStr = (mentorId._id || mentorId).toString();

    if (sessionMentorIdStr !== mentorIdStr) {
      throw ApiError.forbidden('You do not have permission to mark attendance');
    }
    
    const updatedBooking = await bookingRepository.markAttendance(bookingId, attended);
    return updatedBooking;
  }

  /**
   * Add feedback (parent only)
   */
  async addFeedback(bookingId, parentId, rating, review) {
    const booking = await bookingRepository.findById(bookingId);
    
    // Verify booking belongs to parent
    const bookingParentIdStr = (booking.parentId._id || booking.parentId).toString();
    const parentIdStr = (parentId._id || parentId).toString();

    if (bookingParentIdStr !== parentIdStr) {
      throw ApiError.forbidden('You do not have permission to add feedback');
    }
    
    // Check if session was attended
    if (!booking.attended) {
      throw ApiError.badRequest('Can only provide feedback for attended sessions');
    }
    
    const updatedBooking = await bookingRepository.addFeedback(bookingId, rating, review);
    return updatedBooking;
  }

  /**
   * Get booking statistics
   */
  async getBookingStats(parentId = null) {
    const stats = await bookingRepository.getStats(parentId);
    return stats;
  }

  /**
   * Process payment (simplified)
   */
  async processPayment(bookingId) {
    const booking = await bookingRepository.findById(bookingId);
    
    // Simulate payment processing
    booking.payment.status = 'paid';
    booking.payment.paidAt = new Date();
    await booking.save();
    
    return booking;
  }

  /**
   * Check availability
   */
  async checkAvailability(sessionId) {
    const session = await sessionRepository.findById(sessionId);
    
    return {
      sessionId,
      totalCapacity: session.capacity,
      bookedCount: session.bookedCount,
      availableSpots: session.availableSpots,
      isFull: session.isFull,
      waitlistCount: session.waitlistCount
    };
  }
}

export default new BookingService();