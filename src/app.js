// src/app.js
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import cookieParser from "cookie-parser";
// Import models to ensure they're registered (add these)
import "./modules/users/user.model.js";
import "./modules/students/student.model.js"; // Add this
import "./modules/lessons/lesson.model.js"; // Add this
// import mongoSanitize from 'express-mongo-sanitize'; // Comment out for now
// import xss from 'xss-clean';

import {
  apiLimiter,
  authLimiter,
  llmLimiter,
} from "./middleware/rateLimiter.middleware.js";
import errorHandler from "./middleware/error.middleware.js";
import sanitizeMiddleware from "./middleware/sanitize.middleware.js";
import logger from "./utils/logger.js";
import {
  isDevelopment,
  CORS_ORIGIN,
  COOKIE_SECRET,
} from "./config/environment.js";

// Import routes
import authRoutes from "./modules/auth/auth.routes.js";
import studentRoutes from "./modules/students/student.routes.js"; // NEW
import lessonRoutes from "./modules/lessons/lesson.routes.js"; // NEW
import sessionRoutes from "./modules/sessions/session.routes.js"; // NEW
import bookingRoutes from "./modules/bookings/booking.routes.js"; // NEW
import llmRoutes from "./modules/llm/llm.routes.js"; // NEW
const app = express();

// 🛡️ Security middleware
app.use(helmet());

// 🌐 CORS configuration
app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: true,
    optionsSuccessStatus: 200,
  }),
);

// 📦 Compression middleware
app.use(compression());

// 🍪 Cookie parser middleware - USE COOKIE_SECRET HERE
app.use(cookieParser(COOKIE_SECRET)); // Pass the secret here

// 📝 Body parsing middleware - APPLY THESE BEFORE SANITIZATION
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// 🛡️ Custom sanitization middleware (NO MORE ERRORS!)
app.use(sanitizeMiddleware);

// 🛡️ Data sanitization against XSS
// app.use(xss());

// 📊 Logging middleware
if (isDevelopment) {
  app.use(morgan("dev", { stream: logger.stream }));
} else {
  app.use(morgan("combined", { stream: logger.stream }));
}

// ⏱️ Apply rate limiting to all routes
app.use("/api", apiLimiter);

// 🏓 Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  });
});

// 📚 API Routes
app.use("/api/students", studentRoutes); // NEW
app.use("/api/lessons", lessonRoutes); // NEW
app.use("/api/sessions", sessionRoutes); // NEW
app.use("/api/bookings", bookingRoutes); // NEW
app.use("/api/llm", llmRoutes); // NEW - LLM endpoints
// 📚 API Routes - Pass sanitized data to routes
app.use(
  "/api/auth",
  (req, res, next) => {
    // Use sanitized body for auth routes
    if (req.sanitized) {
      req.body = req.sanitized.body;
    }
    next();
  },
  authRoutes,
);

// 🚧 API Info endpoint
app.get("/api", (req, res) => {
  res.json({
    name: "Mentorship Platform API",
    version: "1.0.0",
    status: "running",
    endpoints: {
      health: "/health",
      auth: "/api/auth (signup, login, logout, me)",
      users: "/api/users (coming soon)",
      students: "/api/students (coming soon)",
      lessons: "/api/lessons (coming soon)",
      bookings: "/api/bookings (coming soon)",
      sessions: "/api/sessions (coming soon)",
      llm: "/api/llm (coming soon)",
    },
  });
});

// ❌ 404 handler
app.use("/", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString(),
  });
});

// 🚨 Global error handler
app.use(errorHandler);

export default app;
