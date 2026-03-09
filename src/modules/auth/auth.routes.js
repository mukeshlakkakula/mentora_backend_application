// src/modules/auth/auth.routes.js
import express from "express";
import authController from "./auth.controller.js";
import { protect, optionalAuth } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validation.middleware.js";
import { authLimiter } from "../../middleware/rateLimiter.middleware.js";
import {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "./auth.validation.js";

const router = express.Router();

// Public welcome message for auth base path
router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Authentication API",
    endpoints: {
      signup: "POST /api/auth/signup - Register new user",
      login: "POST /api/auth/login - Login user",
      "refresh-token": "POST /api/auth/refresh-token - Refresh access token",
      "forgot-password":
        "POST /api/auth/forgot-password - Request password reset",
      "reset-password":
        "POST /api/auth/reset-password - Reset password with token",
      me: "GET /api/auth/me - Get current user (requires auth)",
      logout: "POST /api/auth/logout - Logout user (requires auth)",
      "change-password":
        "POST /api/auth/change-password - Change password (requires auth)",
      profile: "PATCH /api/auth/profile - Update profile (requires auth)",
    },
  });
});

// Public routes (with rate limiting)
router.post(
  "/signup",
  authLimiter,
  validate(signupSchema),
  authController.signup,
);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post(
  "/refresh-token",
  authLimiter,
  validate(refreshTokenSchema),
  authController.refreshToken,
);
router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  authLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword,
);

// Protected routes (require authentication)
router.use(protect); // All routes below this require authentication

router.get("/me", authController.getMe);
router.post("/logout", authController.logout);
router.post(
  "/change-password",
  validate(changePasswordSchema),
  authController.changePassword,
);
router.patch(
  "/profile",
  validate(updateProfileSchema),
  authController.updateProfile,
);

router.get("/debug", protect, authController.debug);

export default router;
