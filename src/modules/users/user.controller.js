// src/modules/users/user.controller.js
import userRepository from "./user.repository.js";
import ApiResponse from "../../utils/apiResponse.js";
import ApiError from "../../utils/apiError.js";
import logger from "../../utils/logger.js";
import User from "./user.model.js";
import {
  getSanitizedBody,
  getSanitizedParams,
  getSanitizedQuery,
} from "../../utils/request-helper.js";

class UserController {
  /**
   * GET /users/profile
   * Get current user profile
   */
  async getProfile(req, res, next) {
    try {
      const user = await userRepository.findById(req.userId);

      return res.json(
        ApiResponse.success({ user }, "Profile retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /users/profile
   * Update current user profile
   */
  async updateProfile(req, res, next) {
    try {
      // Use sanitized data
      const updateData = getSanitizedBody(req);

      const user = await userRepository.update(req.userId, updateData);

      logger.info(`User profile updated: ${user.email}`, {
        userId: user._id,
        ip: req.ip,
      });

      return res.json(
        ApiResponse.success({ user }, "Profile updated successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /users
   * Get all users (admin/mentor only)
   */
  async getAllUsers(req, res, next) {
    try {
      // Use sanitized query parameters
      const query = getSanitizedQuery(req);

      const page = parseInt(query.page) || 1;
      const limit = Math.min(parseInt(query.limit) || 10, 100); // Max 100 items
      const role = query.role;
      const search = query.search;

      let result;

      if (search) {
        // Search users by name
        result = await userRepository.searchByName(search, role, page, limit);
      } else if (role) {
        // Filter by role
        result = await userRepository.findByRole(role, page, limit);
      } else {
        // Get all users with pagination
        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
          User.find()
            .skip(skip)
            .limit(limit)
            .sort("-createdAt")
            .select("-password -refreshToken"),
          User.countDocuments(),
        ]);

        result = {
          users,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        };
      }

      logger.debug(`Users retrieved by admin: ${req.user?.email}`, {
        adminId: req.userId,
        filters: { role, search, page, limit },
      });

      return res.json(
        ApiResponse.success(result, "Users retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /users/:id
   * Get user by ID (admin/mentor only)
   */
  async getUserById(req, res, next) {
    try {
      // Use sanitized params
      const params = getSanitizedParams(req);
      const userId = params.id;

      // Validate ObjectId format
      if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
        return next(ApiError.badRequest("Invalid user ID format"));
      }

      const user = await userRepository.findById(userId);

      logger.debug(`User retrieved by ID: ${userId}`, {
        requestedBy: req.userId,
        ip: req.ip,
      });

      return res.json(
        ApiResponse.success({ user }, "User retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /users/stats
   * Get user statistics (admin/mentor only)
   */
  async getUserStats(req, res, next) {
    try {
      const stats = await userRepository.getUserStats();

      logger.debug(`User statistics retrieved`, {
        requestedBy: req.userId,
        ip: req.ip,
      });

      return res.json(
        ApiResponse.success(
          { stats },
          "User statistics retrieved successfully",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /users/:id/deactivate
   * Deactivate user (admin/mentor only)
   */
  async deactivateUser(req, res, next) {
    try {
      // Use sanitized params
      const params = getSanitizedParams(req);
      const userId = params.id;

      // Prevent self-deactivation
      if (userId === req.userId.toString()) {
        return next(ApiError.badRequest("Cannot deactivate your own account"));
      }

      const user = await userRepository.deactivate(userId);

      logger.warn(`User deactivated: ${user.email}`, {
        deactivatedBy: req.userId,
        deactivatedUserId: userId,
        ip: req.ip,
      });

      return res.json(
        ApiResponse.success({ user }, "User deactivated successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /users/:id
   * Delete user (admin/mentor only) - Use with caution
   */
  async deleteUser(req, res, next) {
    try {
      // Use sanitized params
      const params = getSanitizedParams(req);
      const userId = params.id;

      // Prevent self-deletion
      if (userId === req.userId.toString()) {
        return next(ApiError.badRequest("Cannot delete your own account"));
      }

      // Check if user exists before deletion
      const user = await User.findById(userId);
      if (!user) {
        return next(ApiError.notFound("User not found"));
      }

      await User.findByIdAndDelete(userId);

      logger.warn(`User deleted permanently: ${user.email}`, {
        deletedBy: req.userId,
        deletedUserId: userId,
        ip: req.ip,
      });

      return res.json(ApiResponse.success(null, "User deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /users/:id/reactivate
   * Reactivate a deactivated user (admin/mentor only)
   */
  async reactivateUser(req, res, next) {
    try {
      // Use sanitized params
      const params = getSanitizedParams(req);
      const userId = params.id;

      const user = await userRepository.update(userId, { isActive: true });

      logger.info(`User reactivated: ${user.email}`, {
        reactivatedBy: req.userId,
        reactivatedUserId: userId,
        ip: req.ip,
      });

      return res.json(
        ApiResponse.success({ user }, "User reactivated successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /users/export
   * Export users data (admin/mentor only)
   */
  async exportUsers(req, res, next) {
    try {
      // Use sanitized query
      const query = getSanitizedQuery(req);
      const format = query.format || "json"; // json or csv

      const users = await User.find({ isActive: true })
        .select(
          "-password -refreshToken -passwordResetToken -passwordResetExpires",
        )
        .sort("profile.name");

      if (format === "csv") {
        // Convert to CSV
        const csv = this.convertToCSV(users);
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=users.csv");
        return res.send(csv);
      }

      // Default JSON format
      return res.json(
        ApiResponse.success({ users }, "Users exported successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Helper: Convert users to CSV
   */
  convertToCSV(users) {
    const headers = ["ID", "Name", "Email", "Role", "Status", "Created At"];
    const rows = users.map((user) => [
      user._id.toString(),
      user.profile.name,
      user.email,
      user.role,
      user.isActive ? "Active" : "Inactive",
      user.createdAt.toISOString(),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    return csvContent;
  }
}

export default new UserController();
