// src/modules/students/student.repository.js
import Student from "./student.model.js";
import ApiError from "../../utils/apiError.js";
import logger from "../../utils/logger.js";

class StudentRepository {
  /**
   * Create a new student
   */
  async create(studentData) {
    try {
      const student = await Student.create(studentData);
      return student;
    } catch (error) {
      if (error.name === "ValidationError") {
        throw ApiError.badRequest(error.message);
      }
      throw error;
    }
  }

  /**
   * Find student by ID
   */
  async findById(id, includeInactive = false) {
    try {
      logger.debug("Finding student by ID:", id);

      const query = Student.findById(id);

      if (!includeInactive) {
        query.where("isActive").equals(true);
      }

      const student = await query.populate(
        "parentId",
        "email profile.name profile.phone",
      );

      logger.debug(
        "Student found:",
        student
          ? {
            id: student._id,
            parentId: student.parentId,
            name: student.name,
          }
          : "No student found",
      );

      if (!student) {
        throw ApiError.notFound("Student not found");
      }

      return student;
    } catch (error) {
      if (!error.isOperational) {
        logger.error("Error in findById:", error);
      }
      throw error;
    }
  }

  /**
   * Find all students for a parent
   */
  async findByParent(parentId, options = {}) {
    try {
      const { page = 1, limit = 10, includeInactive = false, search } = options;
      const skip = (page - 1) * limit;

      logger.debug("Student repository findByParent:", {
        parentId,
        page,
        limit,
        includeInactive,
        search,
      });

      const query = { parentId };

      if (!includeInactive) {
        query.isActive = true;
      }

      // Add text search if provided
      if (search && search.trim() !== "") {
        query.$text = { $search: search };
      }

      const [students, total] = await Promise.all([
        Student.find(query).skip(skip).limit(limit).sort({ name: 1 }),
        // Removed .populate('bookings') to avoid error
        Student.countDocuments(query),
      ]);

      logger.debug(`Found ${students.length} students for parent ${parentId}`);

      return {
        students,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (!error.isOperational) {
        logger.error("Error in student repository findByParent:", error);
      }
      throw error;
    }
  }

  /**
   * Update student
   */
  async update(id, updateData, parentId) {
    // First verify student belongs to parent
    const student = await Student.findOne({ _id: id, parentId });

    if (!student) {
      throw ApiError.notFound(
        "Student not found or you do not have permission",
      );
    }

    // Remove fields that shouldn't be updated
    delete updateData.parentId;
    delete updateData._id;

    Object.assign(student, updateData);
    await student.save();

    return student;
  }

  /**
   * Delete student (soft delete)
   */
  async delete(id, parentId) {
    const student = await Student.findOne({ _id: id, parentId });

    if (!student) {
      throw ApiError.notFound(
        "Student not found or you do not have permission",
      );
    }

    student.isActive = false;
    await student.save();

    return student;
  }

  /**
   * Permanently delete student (admin only)
   */
  async permanentDelete(id) {
    const student = await Student.findByIdAndDelete(id);

    if (!student) {
      throw ApiError.notFound("Student not found");
    }

    return student;
  }

  /**
   * Reactivate student
   */
  async reactivate(id, parentId) {
    const student = await Student.findOne({ _id: id, parentId });

    if (!student) {
      throw ApiError.notFound(
        "Student not found or you do not have permission",
      );
    }

    student.isActive = true;
    await student.save();

    return student;
  }

  /**
   * Get student statistics for a parent
   */
  async getParentStats(parentId) {
    const stats = await Student.aggregate([
      { $match: { parentId: parentId } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          activeStudents: {
            $sum: { $cond: ["$isActive", 1, 0] },
          },
          averageAge: { $avg: "$age" },
          grades: { $addToSet: "$grade" },
        },
      },
    ]);

    return (
      stats[0] || {
        totalStudents: 0,
        activeStudents: 0,
        averageAge: 0,
        grades: [],
      }
    );
  }

  /**
   * Bulk create students (for testing/import)
   */
  async bulkCreate(studentsData, parentId) {
    const studentsWithParent = studentsData.map((student) => ({
      ...student,
      parentId,
    }));

    const students = await Student.insertMany(studentsWithParent);
    return students;
  }

  /**
   * Check if student belongs to parent
   */
  async verifyOwnership(studentId, parentId) {
    const count = await Student.countDocuments({
      _id: studentId,
      parentId,
      isActive: true,
    });

    return count > 0;
  }
}

export default new StudentRepository();
