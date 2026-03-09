// src/modules/auth/auth.service.js
import userRepository from "../users/user.repository.js";
import jwtUtils from "../../utils/jwt.utils.js";
import ApiError from "../../utils/apiError.js";
import crypto from "crypto";

class AuthService {
  /**
   * Register a new user (Parent or Mentor)
   */
  // In the signup method, add debug logging
  async signup(userData) {
    console.log("Signup data received:", userData); // Debug log

    // Check if user already exists
    const existingUser = await userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw ApiError.conflict("User with this email already exists");
    }

    // Ensure role is set correctly
    if (!userData.role || !["parent", "mentor"].includes(userData.role)) {
      throw ApiError.badRequest("Role must be either parent or mentor");
    }

    console.log("Creating user with role:", userData.role); // Debug log

    // Create user
    const user = await userRepository.create(userData);

    console.log("User created with role:", user.role); // Debug log

    // Generate tokens
    const accessToken = jwtUtils.generateAccessToken(user);
    const refreshToken = jwtUtils.generateRefreshToken(user);

    // Save refresh token
    await userRepository.setRefreshToken(user._id, refreshToken);

    // Update last login
    await userRepository.updateLastLogin(user._id);

    return {
      user,
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Login user
   */
  async login(email, password) {
    // Normalize email (lowercase and trim)
    const normalizedEmail = email ? email.trim().toLowerCase() : "";

    // Get user with password
    const user = await userRepository.findByEmailWithPassword(normalizedEmail);

    if (!user) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    // Check if user is active
    if (!user.isActive) {
      throw ApiError.unauthorized(
        "Your account has been deactivated. Please contact support.",
      );
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw ApiError.unauthorized("Invalid email or password");
    }

    // Generate tokens
    const accessToken = jwtUtils.generateAccessToken(user);
    const refreshToken = jwtUtils.generateRefreshToken(user);

    // Save refresh token
    await userRepository.setRefreshToken(user._id, refreshToken);

    // Update last login
    await userRepository.updateLastLogin(user._id);

    // Remove password from user object
    user.password = undefined;

    return {
      user,
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Logout user
   */
  async logout(userId) {
    await userRepository.removeRefreshToken(userId);
    return { message: "Logged out successfully" };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = jwtUtils.verifyToken(refreshToken);

      // Get user with refresh token included
      const user = await userRepository.findById(decoded.id, false, true);

      if (!user || !user.isActive) {
        throw ApiError.unauthorized("Invalid refresh token");
      }

      // Check if refresh token matches
      if (user.refreshToken !== refreshToken) {
        throw ApiError.unauthorized("Invalid refresh token");
      }

      // Generate new access token
      const accessToken = jwtUtils.generateAccessToken(user);

      return { accessToken };
    } catch (error) {
      console.error("REFRESH TOKEN ERROR:", error);
      throw ApiError.unauthorized(`Invalid refresh token: ${error.message}`);
    }
  }

  /**
   * Get current user profile
   */
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    return user;
  }

  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword) {
    // Get user with password
    const user = await userRepository.findById(userId, true);

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);

    if (!isPasswordValid) {
      throw ApiError.unauthorized("Current password is incorrect");
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Generate new tokens (invalidating old ones)
    const accessToken = jwtUtils.generateAccessToken(user);
    const refreshToken = jwtUtils.generateRefreshToken(user);

    // Save new refresh token
    await userRepository.setRefreshToken(user._id, refreshToken);

    return {
      message: "Password changed successfully",
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Forgot password - generate reset token
   */
  async forgotPassword(email) {
    const user = await userRepository.findByEmail(email);

    if (!user) {
      // Don't reveal if user exists or not for security
      return {
        message:
          "If your email is registered, you will receive a password reset link",
      };
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Hash token and save to database
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save({ validateBeforeSave: false });

    // TODO: Send email with reset token
    // For now, return token (in production, email it)
    return {
      message:
        "If your email is registered, you will receive a password reset link",
      resetToken, // Remove this in production
    };
  }

  /**
   * Reset password
   */
  async resetPassword(token, newPassword) {
    // Hash the token from request
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find user with valid token
    const user = await userRepository.findByResetToken(hashedToken);

    if (!user) {
      throw ApiError.badRequest("Invalid or expired reset token");
    }

    // Update password
    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    // Generate new tokens
    const accessToken = jwtUtils.generateAccessToken(user);
    const refreshToken = jwtUtils.generateRefreshToken(user);

    // Save new refresh token
    await userRepository.setRefreshToken(user._id, refreshToken);

    return {
      message: "Password reset successful",
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /**
   * Update profile
   */
  async updateProfile(userId, profileData) {
    const user = await userRepository.update(userId, { profile: profileData });
    return user;
  }
}

export default new AuthService();
