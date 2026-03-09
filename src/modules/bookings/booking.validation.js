// src/modules/bookings/booking.validation.js
import Joi from 'joi';
import { REGEX, BOOKING_STATUS } from '../../constants/index.js';

// Payment schema
const paymentSchema = Joi.object({
  amount: Joi.number().min(0).required(),
  currency: Joi.string().valid('USD', 'EUR', 'GBP', 'INR').default('USD'),
  status: Joi.string().valid('pending', 'paid', 'refunded', 'failed').default('pending'),
  method: Joi.string().valid('credit_card', 'debit_card', 'paypal', 'wallet', 'free').optional(),
  transactionId: Joi.string().optional()
});

// Create booking validation schema
export const createBookingSchema = Joi.object({
  studentId: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid student ID format',
    'any.required': 'Student ID is required'
  }),
  
  lessonId: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid lesson ID format',
    'any.required': 'Lesson ID is required'
  }),
  
  sessionId: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid session ID format',
    'any.required': 'Session ID is required'
  }),
  
  payment: paymentSchema.required(),
  
  notes: Joi.string().max(500).optional().allow('')
});

// Booking query validation
export const bookingQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string().valid(...Object.values(BOOKING_STATUS)).optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().min(Joi.ref('startDate')).optional()
});

// Cancel booking validation
export const cancelBookingSchema = Joi.object({
  reason: Joi.string().max(500).required().messages({
    'any.required': 'Cancellation reason is required'
  })
});

// Feedback validation
export const feedbackSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required().messages({
    'number.min': 'Rating must be between 1 and 5',
    'number.max': 'Rating must be between 1 and 5',
    'any.required': 'Rating is required'
  }),
  
  review: Joi.string().max(500).optional().allow('')
});

// Booking ID param validation
export const bookingIdSchema = Joi.object({
  id: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid booking ID format'
  })
});

// Booking reference validation
export const bookingReferenceSchema = Joi.object({
  reference: Joi.string().pattern(/^BOK\d{8}\d{4}$/).required().messages({
    'string.pattern.base': 'Invalid booking reference format'
  })
});