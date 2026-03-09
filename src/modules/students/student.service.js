// src/modules/students/student.service.js
import studentRepository from "./student.repository.js";
import ApiError from "../../utils/apiError.js";
import logger from "../../utils/logger.js";

class StudentService {
  /**
   * Create a new student
   */
  async createStudent(parentId, studentData) {
    try {
      logger.debug("Creating student with parentId:", parentId);

      // Add parentId to student data
      const studentWithParent = {
        ...studentData,
        parentId,
      };

      const student = await studentRepository.create(studentWithParent);

      logger.debug("Student created successfully:", {
        studentId: student._id,
        parentId: student.parentId,
      });

      return student;
    } catch (error) {
      if (!error.isOperational) {
        logger.error("Error in createStudent service:", error);
      }
      throw error;
    }
  }

  /**
   * Get student by ID
   */
  async getStudentById(studentId, parentId) {
    try {
      logger.debug("Getting student by ID:", { studentId, parentId });

      const student = await studentRepository.findById(studentId);

      logger.debug("Student retrieved from DB:", {
        studentId: student._id,
        studentParentId: student.parentId.toString(),
        requestParentId: parentId.toString(),
      });

      // Verify ownership
      const belongsToParent = student.belongsToParent(parentId);
      logger.debug("Student belongs to parent?", belongsToParent);

      if (!belongsToParent) {
        throw ApiError.forbidden(
          "You do not have permission to access this student",
        );
      }

      return student;
    } catch (error) {
      if (!error.isOperational) {
        logger.error("Error in getStudentById service:", error);
      }
      throw error;
    }
  }

  /**
   * Get all students for a parent
   */
  async getParentStudents(parentId, queryParams) {
    const { page, limit, includeInactive, search } = queryParams;

    const result = await studentRepository.findByParent(parentId, {
      page,
      limit,
      includeInactive,
      search,
    });

    return result;
  }

  /**
   * Update student
   */
  async updateStudent(studentId, parentId, updateData) {
    const student = await studentRepository.update(
      studentId,
      updateData,
      parentId,
    );
    return student;
  }

  /**
   * Delete student (soft delete)
   */
  async deleteStudent(studentId, parentId) {
    const student = await studentRepository.delete(studentId, parentId);
    return student;
  }

  /**
   * Reactivate student
   */
  async reactivateStudent(studentId, parentId) {
    const student = await studentRepository.reactivate(studentId, parentId);
    return student;
  }

  /**
   * Get parent's student statistics
   */
  async getParentStats(parentId) {
    const stats = await studentRepository.getParentStats(parentId);
    return stats;
  }

  /**
   * Bulk create students (for testing/demo)
   */
  async bulkCreateStudents(parentId, studentsArray) {
    // Validate each student
    for (const student of studentsArray) {
      if (!student.name) {
        throw ApiError.badRequest("Each student must have a name");
      }
    }

    const students = await studentRepository.bulkCreate(
      studentsArray,
      parentId,
    );
    return students;
  }

  /**
   * Verify student ownership
   */
  async verifyOwnership(studentId, parentId) {
    return await studentRepository.verifyOwnership(studentId, parentId);
  }
}

export default new StudentService();
