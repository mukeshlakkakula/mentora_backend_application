// src/middleware/rateLimiter.middleware.js
import rateLimit from 'express-rate-limit';
import { RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS } from '../config/environment.js';
import ApiError from '../utils/apiError.js';

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS, // 15 minutes default
  max: RATE_LIMIT_MAX_REQUESTS, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  },
  skip: (req) => {
    // Skip rate limiting for trusted IPs or in development
    return process.env.NODE_ENV === 'development';
  }
});

// Strict rate limiter for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  }
});

// LLM API rate limiter (stricter)
const llmLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // limit each IP to 50 LLM requests per hour
  message: 'LLM API rate limit exceeded, please try again later.',
  standardHeaders: true,
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  }
});

export { apiLimiter, authLimiter, llmLimiter };