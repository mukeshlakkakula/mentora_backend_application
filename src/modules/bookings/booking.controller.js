// src/modules/bookings/booking.controller.js
import bookingService from './booking.service.js';
import ApiResponse from '../../utils/apiResponse.js';
import logger from '../../utils/logger.js';

class BookingController {
  /**
   * POST /bookings
   * Create a new booking (parent only)
   */
  async createBooking(req, res, next) {
    try {
      const parentId = req.userId;
      const booking = await bookingService.createBooking(parentId, req.body);
      
      logger.info(`Booking created: ${booking.bookingReference} by parent: ${parentId}`);
      
      return res
        .status(201)
        .json(ApiResponse.created({ booking }, 'Booking created successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings
   * Get parent's bookings
   */
  async getMyBookings(req, res, next) {
    try {
      const parentId = req.userId;
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status,
        startDate: req.query.startDate,
        endDate: req.query.endDate
      };

      const result = await bookingService.getParentBookings(parentId, queryParams);
      
      return res.json(ApiResponse.success(result, 'Bookings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/upcoming
   * Get upcoming bookings
   */
  async getUpcomingBookings(req, res, next) {
    try {
      const parentId = req.userId;
      const bookings = await bookingService.getUpcomingBookings(parentId);
      
      return res.json(ApiResponse.success({ bookings }, 'Upcoming bookings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/student/:studentId
   * Get bookings for a specific student
   */
  async getStudentBookings(req, res, next) {
    try {
      const parentId = req.userId;
      const { studentId } = req.params;
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status
      };

      const result = await bookingService.getStudentBookings(studentId, parentId, queryParams);
      
      return res.json(ApiResponse.success(result, 'Student bookings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/session/:sessionId
   * Get bookings for a session (mentor only)
   */
  async getSessionBookings(req, res, next) {
    try {
      const mentorId = req.userId;
      const { sessionId } = req.params;
      
      const bookings = await bookingService.getSessionBookings(sessionId, mentorId);
      
      return res.json(ApiResponse.success({ bookings }, 'Session bookings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/reference/:reference
   * Get booking by reference
   */
  async getBookingByReference(req, res, next) {
    try {
      const { reference } = req.params;
      const userId = req.userId;
      const userRole = req.userRole;
      
      const booking = await bookingService.getBookingByReference(reference, userId, userRole);
      
      return res.json(ApiResponse.success({ booking }, 'Booking retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/:id
   * Get booking by ID
   */
  async getBookingById(req, res, next) {
    try {
      const bookingId = req.params.id;
      const userId = req.userId;
      const userRole = req.userRole;
      
      const booking = await bookingService.getBookingById(bookingId, userId, userRole);
      
      return res.json(ApiResponse.success({ booking }, 'Booking retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /bookings/:id/cancel
   * Cancel booking
   */
  async cancelBooking(req, res, next) {
    try {
      const bookingId = req.params.id;
      const userId = req.userId;
      const userRole = req.userRole;
      const { reason } = req.body;
      
      const booking = await bookingService.cancelBooking(bookingId, userId, userRole, reason);
      
      logger.info(`Booking cancelled: ${booking.bookingReference} by user: ${userId}`);
      
      return res.json(ApiResponse.success({ booking }, 'Booking cancelled successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /bookings/:id/attendance
   * Mark attendance (mentor only)
   */
  async markAttendance(req, res, next) {
    try {
      const bookingId = req.params.id;
      const mentorId = req.userId;
      const { attended } = req.body;
      
      const booking = await bookingService.markAttendance(bookingId, mentorId, attended);
      
      logger.info(`Attendance marked for booking: ${booking.bookingReference}`);
      
      return res.json(ApiResponse.success({ booking }, 'Attendance marked successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /bookings/:id/feedback
   * Add feedback
   */
  async addFeedback(req, res, next) {
    try {
      const bookingId = req.params.id;
      const parentId = req.userId;
      const { rating, review } = req.body;
      
      const booking = await bookingService.addFeedback(bookingId, parentId, rating, review);
      
      logger.info(`Feedback added for booking: ${booking.bookingReference}`);
      
      return res.json(ApiResponse.success({ booking }, 'Feedback added successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /bookings/:id/payment
   * Process payment
   */
  async processPayment(req, res, next) {
    try {
      const bookingId = req.params.id;
      
      const booking = await bookingService.processPayment(bookingId);
      
      logger.info(`Payment processed for booking: ${booking.bookingReference}`);
      
      return res.json(ApiResponse.success({ booking }, 'Payment processed successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/availability/:sessionId
   * Check session availability
   */
  async checkAvailability(req, res, next) {
    try {
      const { sessionId } = req.params;
      
      const availability = await bookingService.checkAvailability(sessionId);
      
      return res.json(ApiResponse.success({ availability }, 'Availability checked successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /bookings/stats
   * Get booking statistics
   */
  async getBookingStats(req, res, next) {
    try {
      const parentId = req.userRole === 'parent' ? req.userId : null;
      const stats = await bookingService.getBookingStats(parentId);
      
      return res.json(ApiResponse.success({ stats }, 'Booking statistics retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export default new BookingController();