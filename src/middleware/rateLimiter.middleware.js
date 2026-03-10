// src/middleware/rateLimiter.middleware.js
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import {
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  LLM_RATE_LIMIT_WINDOW_MS,
  LLM_RATE_LIMIT_MAX_REQUESTS,
} from "../config/environment.js";
import ApiError from "../utils/apiError.js";
import { LLM_CONFIG } from "../config/llm.config.js";
// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS, // 15 minutes default
  max: RATE_LIMIT_MAX_REQUESTS, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  },
  skip: (req) => {
    // Skip rate limiting for trusted IPs or in development
    return process.env.NODE_ENV === "development";
  },
});

// Strict rate limiter for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: "Too many authentication attempts, please try again later.",
  standardHeaders: true,
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  },
});

// LLM API rate limiter (stricter - for cost control) - UPDATED
// const llmLimiter = rateLimit({
//   windowMs: LLM_RATE_LIMIT_WINDOW_MS, // 1 minute default
//   max:
//     process.env.NODE_ENV === "development" ? 1000 : LLM_RATE_LIMIT_MAX_REQUESTS, // Higher limit in development, stricter in production
//   message: "LLM API rate limit exceeded. Please try again later.",
//   standardHeaders: true,
//   handler: (req, res, next, options) => {
//     // Log rate limit hits for monitoring
//     console.warn(`Rate limit hit for IP: ${req.ip}`);
//     next(ApiError.tooManyRequests(options.message));
//   },
//   // Skip rate limiting for trusted IPs or in development
//   // Skip rate limiting in development
//   skip: (req) => {
//     return process.env.NODE_ENV === "development"; // Skip entirely in dev
//   },
// });

const llmLimiter = (req, res, next) => {
  // This middleware does nothing - passes through
  next();
};

// Even stricter limiter for anonymous users (if needed)
const anonymousLlmLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 requests per hour for anonymous
  message: "Anonymous users are limited to 10 LLM requests per hour.",
  standardHeaders: true,
  keyGenerator: (req, res) => {
    // Use user ID when available, otherwise a safe, IPv6-aware IP key
    return req.userId ? String(req.userId) : ipKeyGenerator(req, res);
  },
  handler: (req, res, next, options) => {
    next(ApiError.tooManyRequests(options.message));
  },
});
export { apiLimiter, authLimiter, llmLimiter, anonymousLlmLimiter };
