// src/modules/users/user.repository.js
import User from "./user.model.js";
import ApiError from "../../utils/apiError.js";

class UserRepository {
  /**
   * Create a new user
   */
  async create(userData) {
    try {
      const user = await User.create(userData);
      // Remove password from returned object
      user.password = undefined;
      return user;
    } catch (error) {
      if (error.code === 11000) {
        throw ApiError.conflict("User with this email already exists");
      }
      throw error;
    }
  }

  /**
   * Find user by email (with password for authentication)
   */
  async findByEmailWithPassword(email) {
    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    return user;
  }

  /**
   * Find user by ID
   */
  async findById(id, includePassword = false, includeRefreshToken = false) {
    let query = User.findById(id);

    if (includePassword) {
      query = query.select("+password");
    }

    if (includeRefreshToken) {
      query = query.select("+refreshToken");
    }

    // Only populate if models exist (check if they're registered)
    try {
      // Check if Student model is registered
      if (mongoose.connection.modelNames().includes("Student")) {
        query = query.populate("students");
      }
    } catch (error) {
      // Silently fail if model doesn't exist
      console.debug("Student model not yet registered, skipping populate");
    }

    try {
      // Check if Lesson model is registered
      if (mongoose.connection.modelNames().includes("Lesson")) {
        query = query.populate("lessons");
      }
    } catch (error) {
      // Silently fail if model doesn't exist
      console.debug("Lesson model not yet registered, skipping populate");
    }

    const user = await query;

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    return user;
  }

  /**
   * Find user by email
   */
  async findByEmail(email) {
    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const user = await User.findOne({ email: normalizedEmail });
    return user;
  }

  /**
   * Update user
   */
  async update(id, updateData) {
    // Remove sensitive fields that shouldn't be updated directly
    delete updateData.password;
    delete updateData.role;
    delete updateData.refreshToken;

    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true, // Return updated document
      runValidators: true, // Run schema validators
    });

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    return user;
  }

  /**
   * Update last login
   */
  async updateLastLogin(id) {
    await User.findByIdAndUpdate(id, {
      lastLogin: new Date(),
    });
  }

  /**
   * Set refresh token
   */
  async setRefreshToken(id, refreshToken) {
    await User.findByIdAndUpdate(id, {
      refreshToken,
    });
  }

  /**
   * Remove refresh token (logout)
   */
  async removeRefreshToken(id) {
    await User.findByIdAndUpdate(id, {
      refreshToken: null,
    });
  }

  /**
   * Find users by role
   */
  async findByRole(role, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find({ role, isActive: true })
        .skip(skip)
        .limit(limit)
        .sort("-createdAt"),
      User.countDocuments({ role, isActive: true }),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Search users by name
   */
  async searchByName(searchTerm, role = null, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const query = {
      "profile.name": { $regex: searchTerm, $options: "i" },
      isActive: true,
    };

    if (role) {
      query.role = role;
    }

    const [users, total] = await Promise.all([
      User.find(query).skip(skip).limit(limit).sort("profile.name"),
      User.countDocuments(query),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Deactivate user (soft delete)
   */
  async deactivate(id) {
    const user = await User.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true },
    );

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    return user;
  }

  /**
   * Find user by password reset token
   */
  async findByResetToken(hashedToken) {
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });
    return user;
  }

  /**
   * Check if user exists
   */
  async exists(email) {
    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const count = await User.countDocuments({ email: normalizedEmail });
    return count > 0;
  }

  /**
   * Get user statistics
   */
  async getUserStats() {
    const stats = await User.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
          active: {
            $sum: { $cond: ["$isActive", 1, 0] },
          },
        },
      },
    ]);

    return stats;
  }
}

// Export singleton instance
export default new UserRepository();
