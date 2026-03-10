// src/modules/bookings/booking.routes.js
import express from 'express';
import bookingController from './booking.controller.js';
import { protect, authorize } from '../../middleware/auth.middleware.js';
import validate from '../../middleware/validation.middleware.js';
import {
  createBookingSchema,
  bookingQuerySchema,
  cancelBookingSchema,
  feedbackSchema,
  bookingIdSchema,
  bookingReferenceSchema
} from './booking.validation.js';

const router = express.Router();

// All booking routes require authentication
router.use(protect);

// Parent routes
router.get('/availability/:sessionId', bookingController.checkAvailability);

// Parent only routes
router.use(authorize('parent'));

router.route('/')
  .post(
    validate(createBookingSchema),
    bookingController.createBooking
  )
  .get(
    validate(bookingQuerySchema, 'query'),
    bookingController.getMyBookings
  );

router.get('/upcoming', bookingController.getUpcomingBookings);
router.get('/stats', bookingController.getBookingStats);
router.get('/reference/:reference', 
  validate(bookingReferenceSchema, 'params'),
  bookingController.getBookingByReference
);

router.get('/student/:studentId',
  validate(bookingQuerySchema, 'query'),
  bookingController.getStudentBookings
);

router.route('/:id')
  .get(
    validate(bookingIdSchema, 'params'),
    bookingController.getBookingById
  );

router.post('/:id/cancel',
  validate(bookingIdSchema, 'params'),
  validate(cancelBookingSchema),
  bookingController.cancelBooking
);

router.post('/:id/feedback',
  validate(bookingIdSchema, 'params'),
  validate(feedbackSchema),
  bookingController.addFeedback
);

router.post('/:id/payment',
  validate(bookingIdSchema, 'params'),
  bookingController.processPayment
);

// Mentor routes for session bookings
router.get('/session/:sessionId',
  authorize('mentor'),
  bookingController.getSessionBookings
);

router.post('/:id/attendance',
  authorize('mentor'),
  validate(bookingIdSchema, 'params'),
  bookingController.markAttendance
);

export default router;