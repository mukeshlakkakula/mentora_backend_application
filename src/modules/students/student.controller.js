// src/modules/students/student.controller.js
import studentService from "./student.service.js";
import ApiResponse from "../../utils/apiResponse.js";
import logger from "../../utils/logger.js";

class StudentController {
  /**
   * POST /students
   * Create a new student
   */
  async createStudent(req, res, next) {
    try {
      const parentId = req.userId;
      const student = await studentService.createStudent(parentId, req.body);

      logger.info(`Student created: ${student.name} by parent: ${parentId}`);

      return res
        .status(201)
        .json(ApiResponse.created({ student }, "Student created successfully"));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /students
   * Get all students for the authenticated parent
   */
  async getMyStudents(req, res, next) {
    try {
      const parentId = req.userId;

      // Use validatedQuery if available, otherwise use req.query
      const queryParams = req.validatedQuery || {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        includeInactive: req.query.includeInactive === "true",
        search: req.query.search,
      };

      const result = await studentService.getParentStudents(
        parentId,
        queryParams,
      );

      return res.json(
        ApiResponse.success(result, "Students retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /students/:id
   * Get a specific student by ID
   */
  async getStudentById(req, res, next) {
    try {
      const parentId = req.userId;
      // Use validatedParams if available, otherwise use req.params
      const studentId = req.validatedParams?.id || req.params.id;

      const student = await studentService.getStudentById(studentId, parentId);

      return res.json(
        ApiResponse.success({ student }, "Student retrieved successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /students/:id
   * Update a student
   */
  async updateStudent(req, res, next) {
    try {
      const parentId = req.userId;
      const studentId = req.validatedParams?.id || req.params.id;

      const student = await studentService.updateStudent(
        studentId,
        parentId,
        req.body,
      );

      logger.info(`Student updated: ${student.name} by parent: ${parentId}`);

      return res.json(
        ApiResponse.success({ student }, "Student updated successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /students/:id
   * Soft delete a student
   */
  async deleteStudent(req, res, next) {
    try {
      const parentId = req.userId;
      const studentId = req.validatedParams?.id || req.params.id;

      const student = await studentService.deleteStudent(studentId, parentId);

      logger.info(`Student deleted: ${student.name} by parent: ${parentId}`);

      return res.json(
        ApiResponse.success(null, "Student deleted successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /students/:id/reactivate
   * Reactivate a deleted student
   */
  async reactivateStudent(req, res, next) {
    try {
      const parentId = req.userId;
      const studentId = req.validatedParams?.id || req.params.id;

      const student = await studentService.reactivateStudent(
        studentId,
        parentId,
      );

      logger.info(
        `Student reactivated: ${student.name} by parent: ${parentId}`,
      );

      return res.json(
        ApiResponse.success({ student }, "Student reactivated successfully"),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /students/stats
   * Get student statistics for parent
   */
  async getStudentStats(req, res, next) {
    try {
      const parentId = req.userId;

      const stats = await studentService.getParentStats(parentId);

      return res.json(
        ApiResponse.success(
          { stats },
          "Student statistics retrieved successfully",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /students/bulk
   * Bulk create students (for testing/demo)
   */
  async bulkCreateStudents(req, res, next) {
    try {
      const parentId = req.userId;
      const { students } = req.body;

      if (!Array.isArray(students) || students.length === 0) {
        return res
          .status(400)
          .json(ApiResponse.error("Students array is required"));
      }

      const createdStudents = await studentService.bulkCreateStudents(
        parentId,
        students,
      );

      logger.info(
        `Bulk created ${createdStudents.length} students by parent: ${parentId}`,
      );

      return res
        .status(201)
        .json(
          ApiResponse.created(
            { students: createdStudents },
            `${createdStudents.length} students created successfully`,
          ),
        );
    } catch (error) {
      next(error);
    }
  }
}

export default new StudentController();
