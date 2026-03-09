// src/modules/llm/llm.routes.js
import express from "express";
import llmController from "./llm.controller.js";
import {
  protect,
  authorize,
  optionalAuth,
} from "../../middleware/auth.middleware.js";
import { llmLimiter } from "../../middleware/rateLimiter.middleware.js";
import validate from "../../middleware/validation.middleware.js";
import { summarizeSchema } from "./llm.validation.js";

const router = express.Router();

// Public routes with rate limiting
router.post(
  "/summarize",
  validate(summarizeSchema),
  llmLimiter, // Stricter rate limiting for LLM endpoints
  llmController.summarize,
);

// Health check (public, no rate limiting)
router.get("/health", llmController.healthCheck);

// Protected routes (require authentication)
router.use(protect);

// Admin routes (mentor only)
router.get("/stats", authorize("mentor"), llmController.getStats);
router.post("/clear-cache", authorize("mentor"), llmController.clearCache);

export default router;
