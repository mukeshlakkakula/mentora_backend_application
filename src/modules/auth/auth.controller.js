// src/modules/auth/auth.controller.js
import authService from "./auth.service.js";
import ApiResponse from "../../utils/apiResponse.js";
import logger from "../../utils/logger.js";
import { NODE_ENV, COOKIE_SECURE } from "../../config/environment.js";
import { getSanitizedBody, getSanitizedParams, getSanitizedQuery } from "../../utils/request-helper.js";

class AuthController {
  /**
   * POST /auth/signup
   * Register a new user (parent or mentor)
   */
  signup = async (req, res, next) => {
    try {
      // Use sanitized data
      const userData = getSanitizedBody(req);
      
      const { user, tokens } = await authService.signup(userData);

      // Set refresh token as HTTP-only cookie
      this.setRefreshTokenCookie(res, tokens.refreshToken);

      logger.info(`New user signed up: ${user.email} (${user.role})`, {
        userId: user._id,
        role: user.role,
        ip: req.ip
      });

      return res.status(201).json(
        ApiResponse.created(
          {
            user,
            accessToken: tokens.accessToken,
          },
          "User registered successfully",
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/login
   * Login user
   */
  login = async (req, res, next) => {
    try {
      // Use sanitized data
      const { email, password } = getSanitizedBody(req);
      
      const { user, tokens } = await authService.login(email, password);

      // Set refresh token as HTTP-only cookie
      this.setRefreshTokenCookie(res, tokens.refreshToken);

      logger.info(`User logged in: ${user.email}`, {
        userId: user._id,
        role: user.role,
        ip: req.ip
      });

      return res.json(
        ApiResponse.success(
          {
            user,
            accessToken: tokens.accessToken,
          },
          "Login successful",
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/logout
   * Logout user
   */
  logout = async (req, res, next) => {
    try {
      await authService.logout(req.userId);

      // Clear refresh token cookie with same options
      this.clearRefreshTokenCookie(res);

      // Clear access token cookie if using cookie-based auth
      this.clearAccessTokenCookie(res);

      logger.info(`User logged out: ${req.user?.email}`, {
        userId: req.userId,
        ip: req.ip
      });

      return res.json(ApiResponse.success(null, "Logged out successfully"));
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/refresh-token
   * Get new access token using refresh token
   */
  refreshToken = async (req, res, next) => {
    try {
      // Get refresh token from cookie or sanitized request body
      const refreshToken = req.cookies?.refreshToken || getSanitizedBody(req).refreshToken;

      if (!refreshToken) {
        return res
          .status(400)
          .json(ApiResponse.error("Refresh token required"));
      }

      const { accessToken } = await authService.refreshToken(refreshToken);

      logger.debug(`Token refreshed for user`, {
        ip: req.ip
      });

      return res.json(
        ApiResponse.success({ accessToken }, "Token refreshed successfully"),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /auth/me
   * Get current user profile
   */
  getMe = async (req, res, next) => {
    try {
      const user = await authService.getMe(req.userId);
      
      return res.json(
        ApiResponse.success({ user }, "User profile retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/change-password
   * Change user password
   */
  changePassword = async (req, res, next) => {
    try {
      // Use sanitized data
      const { currentPassword, newPassword } = getSanitizedBody(req);
      
      const { message, tokens } = await authService.changePassword(
        req.userId,
        currentPassword,
        newPassword,
      );

      // Set new refresh token cookie
      this.setRefreshTokenCookie(res, tokens.refreshToken);

      logger.info(`Password changed for user: ${req.user?.email}`, {
        userId: req.userId,
        ip: req.ip
      });

      return res.json(
        ApiResponse.success(
          {
            accessToken: tokens.accessToken,
          },
          message,
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/forgot-password
   * Request password reset
   */
  forgotPassword = async (req, res, next) => {
    try {
      // Use sanitized data
      const { email } = getSanitizedBody(req);
      
      const result = await authService.forgotPassword(email);

      logger.info(`Password reset requested for email: ${email}`, {
        ip: req.ip
      });

      return res.json(ApiResponse.success(result, "Password reset email sent"));
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /auth/reset-password
   * Reset password with token
   */
  resetPassword = async (req, res, next) => {
    try {
      // Use sanitized data
      const { token, password } = getSanitizedBody(req);
      
      const { message, tokens } = await authService.resetPassword(
        token,
        password,
      );

      // Set new refresh token cookie
      this.setRefreshTokenCookie(res, tokens.refreshToken);

      logger.info(`Password reset successful`, {
        ip: req.ip
      });

      return res.json(
        ApiResponse.success(
          {
            accessToken: tokens.accessToken,
          },
          message,
        ),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /auth/profile
   * Update user profile
   */
  updateProfile = async (req, res, next) => {
    try {
      // Use sanitized data
      const { profile } = getSanitizedBody(req);
      
      const user = await authService.updateProfile(
        req.userId,
        profile,
      );

      logger.info(`User profile updated: ${user.email}`, {
        userId: user._id,
        ip: req.ip
      });

      return res.json(
        ApiResponse.success({ user }, "Profile updated successfully"),
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * Helper: Set refresh token as HTTP-only cookie
   */
  setRefreshTokenCookie = (res, refreshToken) => {
    const cookieOptions = {
      httpOnly: true,
      secure: COOKIE_SECURE, // Use from environment
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      path: '/api/auth/refresh-token' // Restrict cookie path
    };
    
    res.cookie("refreshToken", refreshToken, cookieOptions);
  };

  /**
   * Helper: Clear refresh token cookie
   */
  clearRefreshTokenCookie = (res) => {
    const cookieOptions = {
      httpOnly: true,
      secure: COOKIE_SECURE,
      sameSite: "strict",
      path: '/api/auth/refresh-token'
    };
    
    res.clearCookie("refreshToken", cookieOptions);
  };

  /**
   * Helper: Clear access token cookie
   */
  clearAccessTokenCookie = (res) => {
    const cookieOptions = {
      httpOnly: true,
      secure: COOKIE_SECURE,
      sameSite: "strict",
      path: '/'
    };
    
    res.clearCookie("token", cookieOptions);
  };

  // Add this method to AuthController class

/**
 * GET /auth/debug
 * Debug endpoint to check user role and token (REMOVE IN PRODUCTION)
 */
async debug(req, res, next) {
  try {
    // This should only be available in development
    if (process.env.NODE_ENV === 'production') {
      return res.status(404).json({ message: 'Not found' });
    }

    const token = req.headers.authorization?.split(' ')[1];
    let decoded = null;
    
    if (token) {
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (e) {
        // Token invalid
      }
    }

    res.json({
      authenticated: !!req.user,
      user: req.user ? {
        id: req.user._id,
        email: req.user.email,
        role: req.user.role,
        name: req.user.profile?.name
      } : null,
      token: token ? {
        present: true,
        decoded: decoded
      } : {
        present: false
      },
      headers: {
        authorization: req.headers.authorization ? 'Present' : 'Missing'
      }
    });
  } catch (error) {
    next(error);
  }
}
}

export default new AuthController();